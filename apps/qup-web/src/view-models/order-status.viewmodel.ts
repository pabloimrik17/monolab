import { injectable } from "inversify";
import { createSignal } from "solid-js";
import { BaseViewModel } from "@m0n0lab/solid-clean";
import { getPublicGuestOrders } from "../server/data.ts";
import { createCoalescingRefetch } from "../services/coalescing-refetch.ts";
import { createLiveStream } from "../services/live-stream.ts";
import { SESSION_ORDER_EVENTS, sessionEventsUrl } from "../services/sse-url.ts";
import type { CoalescingRefetch } from "../services/coalescing-refetch.ts";
import type { LiveStream } from "../services/live-stream.ts";
import type { PublicOrderSummaryDto } from "@m0n0lab/qup-shared";

@injectable()
export class OrderStatusViewModel extends BaseViewModel {
    private readonly _loading = createSignal(false);
    private readonly _error = createSignal("");
    private readonly _orders = createSignal<PublicOrderSummaryDto[]>([]);
    private _sessionCode = "";
    private _guestName = "";
    private _refetch: CoalescingRefetch | null = null;

    get loading() {
        return this._loading[0];
    }
    get error() {
        return this._error[0];
    }
    get orders() {
        return this._orders[0];
    }

    setSessionCode(code: string): void {
        this._sessionCode = code;
    }

    setGuestName(name: string): void {
        this._guestName = name;
    }

    override async didMount(): Promise<void> {
        // The server does the filtering and refuses the read without a name, so there is
        // nothing to ask for until the screen knows whose orders these are.
        if (!this._guestName) {
            this._error[1]("Add your name to the link to see your orders");
            return;
        }

        this._loading[1](true);
        this._refetch = createCoalescingRefetch({
            fetch: () => getPublicGuestOrders(this._sessionCode, this._guestName),
            // `visibleUntil` rides along on the shared public projection and is deliberately
            // ignored: retention is a board concern, and a guest sees their own orders
            // however long ago they were served.
            apply: (orders) => {
                this._orders[1](orders);
                this._error[1]("");
            },
            onError: (e) =>
                this._error[1](e instanceof Error ? e.message : "Failed to load orders"),
        });
        this.addCleanup(() => this._refetch?.stop());
        const stream = this.createStream();
        this.addCleanup(() => stream.stop());

        await this._refetch.trigger();
        this._loading[1](false);

        // A stream opened for a session this screen could not read only errors; nothing to
        // keep live until the first read has actually landed.
        if (!this._error[0]()) {
            stream.open(sessionEventsUrl(this._sessionCode));
        }
    }

    // While the stream is down the screen keeps the orders it last read.
    private createStream(): LiveStream {
        const refetch = () => void this._refetch?.trigger();
        return createLiveStream({
            listeners: Object.fromEntries(SESSION_ORDER_EVENTS.map((event) => [event, refetch])),
            onReconnect: refetch,
        });
    }
}
