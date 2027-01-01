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

const AGE_REFRESH_MS = 30_000;

@injectable()
export class OrderQueueViewModel extends BaseViewModel {
    private readonly _loading = createSignal(false);
    private readonly _error = createSignal("");
    private readonly _streamLost = createSignal(false);
    private readonly _session = createSignal<SessionDto | undefined>(undefined);
    private readonly _orders = createSignal<OrderDto[]>([]);
    private readonly _loaded = createSignal(false);
    private readonly _now = createSignal(Date.now());
    private _sessionId = "";
    private _refetch: CoalescingRefetch | null = null;

    get loading() {
        return this._loading[0];
    }
    get session() {
        return this._session[0];
    }
    /** True once a read of the orders has been applied; never goes back. */
    get loaded() {
        return this._loaded[0];
    }

    readonly error = (): string =>
        this._error[0]() || (this._streamLost[0]() ? "Lost connection to live updates" : "");

    // The API returns arrival order, which is Pending's order.
    readonly pending = (): OrderDto[] =>
        this._orders[0]().filter((order) => order.status === "PENDING");

    // `updatedAt` is when the order took its current status.
    readonly preparing = (): OrderDto[] =>
        this._orders[0]()
            .filter((order) => order.status === "PREPARING")
            .sort((a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt));

    readonly finished = (): OrderDto[] =>
        this._orders[0]()
            .filter((order) => order.status === "DONE" || order.status === "CANCELLED")
            .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    readonly age = (order: OrderDto): string => {
        const minutes = Math.floor((this._now[0]() - Date.parse(order.createdAt)) / 60_000);
        if (minutes < 1) return "just now";
        if (minutes < 60) return `${minutes} min ago`;
        return `${Math.floor(minutes / 60)} h ${minutes % 60} min ago`;
    };

    setSessionId(id: string): void {
        this._sessionId = id;
    }

    override async didMount(): Promise<void> {
        this._loading[1](true);
        this.watchClock();
        this._refetch = createCoalescingRefetch({
            fetch: () => getSessionOrders(this._sessionId),
            apply: (orders) => {
                this._orders[1](orders);
                this._loaded[1](true);
            },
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
            this.patchOrder(orderId, status);
        } catch (e) {
            this._error[1](e instanceof Error ? e.message : "Failed to update order status");
        }
    }

    async handleCancelOrder(orderId: string): Promise<void> {
        this._error[1]("");
        try {
            await cancelOrder(orderId);
            this.patchOrder(orderId, "CANCELLED");
        } catch (e) {
            this._error[1](e instanceof Error ? e.message : "Failed to cancel order");
        }
    }

    // The host's own mutations still land optimistically: the refetch only has to cover
    // other people's changes, so the buttons stay as responsive as they were.
    private patchOrder(orderId: string, status: OrderDto["status"]): void {
        this._orders[1]((prev) => {
            const order = prev.find((o) => o.id === orderId);
            // The live event's refetch may land first, and a finished order is final:
            // the server's value wins.
            if (
                !order ||
                order.status === status ||
                order.status === "DONE" ||
                order.status === "CANCELLED"
            )
                return prev;

            // A sort key until the next read, placed after every held one. The browser's
            // clock may disagree with the server's.
            const latest = Math.max(...prev.map((o) => Date.parse(o.updatedAt)));
            const updatedAt = new Date(latest + 1).toISOString();
            return prev.map((o) => (o === order ? { ...o, status, updatedAt } : o));
        });
    }

    private watchClock(): void {
        const tick = () => this._now[1](Date.now());
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") tick();
        };
        const interval = setInterval(tick, AGE_REFRESH_MS);
        document.addEventListener("visibilitychange", onVisibilityChange);
        this.addCleanup(() => clearInterval(interval));
        this.addCleanup(() => document.removeEventListener("visibilitychange", onVisibilityChange));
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
