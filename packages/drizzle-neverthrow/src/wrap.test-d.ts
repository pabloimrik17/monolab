import { describe, expectTypeOf, it } from "vitest";
import { wrap } from "./wrap.ts";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { ResultAsync } from "neverthrow";

declare const database: NodePgDatabase;

describe("wrap", () => {
    it("types the result by the callback's resolved value and the factory's error", () => {
        class DomainError extends Error {
            override name = "DomainError";
        }
        const client = wrap(database, { toError: () => new DomainError() });

        const result = client.select(async () => Promise.resolve([{ id: 1 }]));

        expectTypeOf(result).toEqualTypeOf<ResultAsync<{ id: number }[], DomainError>>();
    });

    it("hands each operation only its own slice of the database", () => {
        const client = wrap(database, { toError: (cause) => cause });

        client.select(async (tx) => {
            // @ts-expect-error select must not expose insert
            tx.insert;
            return Promise.resolve([]);
        });
        client.insert(async (tx) => {
            // @ts-expect-error insert must not expose select
            tx.select;
            return Promise.resolve([]);
        });
    });
});
