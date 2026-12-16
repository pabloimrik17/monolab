import { inject, injectable } from "inversify";
import { err, ok, type Result, type ResultAsync } from "neverthrow";
import { QUOTES_DATA } from "#data/server/tokens.ts";
import type {
    FinnhubAuthError,
    FinnhubClient,
    FinnhubQuoteResponse,
    FinnhubUpstreamError,
} from "#data/server/infra/http/finnhub.client.ts";
import type { Quote } from "#domain/value-object/quote.value-object.ts";

class NoQuoteDataError extends Error {
    readonly code = "NO_QUOTE_DATA";
    constructor(symbol: string, options?: ErrorOptions) {
        super(`No data for symbol: ${symbol}`, options);
        this.name = "NoQuoteDataError";
    }
}

export interface FinnhubQuoteFetch {
    readonly quotes: ReadonlyMap<string, Quote>;
    readonly failures: ReadonlyMap<string, FinnhubUpstreamError>;
}

function toQuote(
    symbol: string,
    { c, d, dp }: FinnhubQuoteResponse,
): Result<Quote, NoQuoteDataError> {
    // Finnhub answers unknown symbols with an empty quote (`c: 0`, `d`/`dp` null).
    return c === 0 || d == null || dp == null
        ? err(new NoQuoteDataError(symbol))
        : ok({ symbol, price: c, change: d, changePercent: dp, updatedAt: new Date() });
}

@injectable()
export class QuoteFinnhubDatasource {
    constructor(@inject(QUOTES_DATA.FinnhubClient) private readonly finnhub: FinnhubClient) {}

    getQuotes(symbols: string[]): ResultAsync<FinnhubQuoteFetch, FinnhubAuthError> {
        return this.finnhub
            .getQuotes(symbols.map((s) => s.toUpperCase()))
            .map(({ responses, failures }) => {
                const quotes = new Map<string, Quote>();
                for (const [symbol, response] of responses) {
                    const quote = toQuote(symbol, response);
                    if (quote.isOk()) {
                        quotes.set(symbol, quote.value);
                    } else {
                        console.error(`[QuoteFinnhubDatasource] ${quote.error.message}`);
                    }
                }
                for (const [symbol, failure] of failures) {
                    console.error(
                        `[QuoteFinnhubDatasource] ${symbol} failed upstream: ${failure.name}: ${failure.message}`,
                    );
                }
                return { quotes, failures };
            });
    }
}
