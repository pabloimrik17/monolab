import { injectable } from "inversify";
import { createSignal } from "solid-js";
import { BaseViewModel } from "@m0n0lab/solid-clean";
import { getSession, getSessionOrders } from "../server/host-data.ts";
import { cancelOrder, updateOrderStatus } from "../server/mutations.ts";
import { createCoalescingRefetch } from "../services/coalescing-refetch.ts";
import { createLiveStream } from "../services/live-stream.ts";
import { SESSION_ORDER_EVENTS, sessionEventsUrl } from "../services/sse-url.ts";
import type { CoalescingRefetch } from "../services/coalescing-refetch.ts";
import type { LiveStream } from "../services/live-stream.ts";
import type { OrderDto, SessionDto, UpdateOrderStatusRequest } from "@m0n0lab/qup-shared";

@injectable()
export class OrderQueueViewModel extends BaseViewModel {
    private readonly _loading = createSignal(false);
    private readonly _error = createSignal("");
    private readonly _streamLost = createSignal(false);
    private readonly _session = createSignal<SessionDto | undefined>(undefined);
    private readonly _orders = createSignal<OrderDto[]>([]);
    private _sessionId = "";
    private _refetch: CoalescingRefetch | null = null;

    get loading() {
        return this._loading[0];
    }
    get session() {
        return this._session[0];
    }
    get orders() {
        return this._orders[0];
    }

    readonly error = (): string =>
        this._error[0]() || (this._streamLost[0]() ? "Lost connection to live updates" : "");

    setSessionId(id: string): void {
        this._sessionId = id;
    }

    override async didMount(): Promise<void> {
        this._loading[1](true);
        this._refetch = createCoalescingRefetch({
            fetch: () => getSessionOrders(this._sessionId),
            apply: (orders) => this._orders[1](orders),
            onError: (e) =>
                this._error[1](e instanceof Error ? e.message : "Failed to load orders"),
        });
        this.addCleanup(() => this._refetch?.stop());
        const stream = this.createStream();
        this.addCleanup(() => stream.stop());

        try {
            // The first load goes through the helper too, so there is only ever one path
            // from this screen to the snapshot.
            const [session] = await Promise.all([
                getSession(this._sessionId),
                this._refetch.trigger(),
            ]);
            this._session[1](session);
            stream.open(sessionEventsUrl(session.code));
        } catch (e) {
            this._error[1](e instanceof Error ? e.message : "Failed to load session");
        } finally {
            this._loading[1](false);
        }
    }

    async handleUpdateStatus(
        orderId: string,
        status: UpdateOrderStatusRequest["status"],
    ): Promise<void> {
        this._error[1]("");
        try {
            await updateOrderStatus(orderId, { status });
            this.patchOrder(orderId, { status });
        } catch (e) {
            this._error[1](e instanceof Error ? e.message : "Failed to update order status");
        }
    }

    async handleCancelOrder(orderId: string): Promise<void> {
        this._error[1]("");
        try {
            await cancelOrder(orderId);
            this.patchOrder(orderId, { status: "CANCELLED" });
        } catch (e) {
            this._error[1](e instanceof Error ? e.message : "Failed to cancel order");
        }
    }

    // The host's own mutations still land optimistically: the refetch only has to cover
    // other people's changes, so the buttons stay as responsive as they were.
    private patchOrder(orderId: string, changes: Partial<OrderDto>): void {
        this._orders[1]((previous) =>
            previous.map((o) => (o.id === orderId ? { ...o, ...changes } : o)),
        );
    }

    private createStream(): LiveStream {
        // The refetch reads the protected snapshot: the stream is public, so the notes and
        // customizations this screen shows exist only there.
        const refetch = () => void this._refetch?.trigger();
        return createLiveStream({
            listeners: Object.fromEntries(SESSION_ORDER_EVENTS.map((event) => [event, refetch])),
            onLost: () => this._streamLost[1](true),
            onReconnect: () => {
                this._streamLost[1](false);
                refetch();
            },
        });
    }
}
