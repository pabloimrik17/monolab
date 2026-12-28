// An EventSource that outlives an HTTP error. The browser retries a refused or dropped connection
// on its own, but any answer other than a 200 stream closes the EventSource for good, and a proxy
// in front of a stopped API answers exactly that.
export interface LiveStream {
    /** Open the stream and keep it open until `stop`. */
    open(url: string): void;
    /** Close for good, any pending retry included. */
    stop(): void;
}

export interface LiveStreamOptions {
    listeners: Record<string, () => void>;
    onLost?: () => void;
    /** The stream is back. Events sent while it was down are lost, so read the snapshot again. */
    onReconnect: () => void;
    /** The API refuses this stream (the session closed or does not exist): no more retries. */
    onEnded?: () => void;
}

// What browsers wait by default before their own retry.
const RETRY_MS = 3000;
// Comfortably above a slow healthy answer.
const STATUS_TIMEOUT_MS = 10_000;

export function createLiveStream(options: LiveStreamOptions): LiveStream {
    const stopped = new AbortController();
    let source: EventSource | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let lost = false;

    const connect = (url: string): void => {
        const es = new EventSource(url);
        for (const [event, listener] of Object.entries(options.listeners)) {
            es.addEventListener(event, listener);
        }
        es.onopen = () => {
            if (!lost) return;
            lost = false;
            options.onReconnect();
        };
        es.onerror = () => {
            lost = true;
            options.onLost?.();
            if (es.readyState === EventSource.CLOSED) retryLater(url);
        };
        source = es;
    };

    const retryLater = (url: string): void => {
        retry = setTimeout(() => void reconnect(url), RETRY_MS);
    };

    // EventSource hides the status, so ask with fetch first. A 4xx that can be read is the API's
    // own: the proxy's errors carry no CORS header, so for them fetch rejects.
    const reconnect = async (url: string): Promise<void> => {
        const status = await fetchStatus(url, stopped.signal);
        if (stopped.signal.aborted) return;
        if (status === 200) connect(url);
        else if (status >= 400 && status < 500) options.onEnded?.();
        else retryLater(url);
    };

    return {
        open(url: string): void {
            if (!stopped.signal.aborted) connect(url);
        },
        stop(): void {
            stopped.abort();
            clearTimeout(retry);
            source?.close();
        },
    };
}

/** The status `url` answers with, its body dropped; 0 when there is no readable answer in time. */
async function fetchStatus(url: string, stop: AbortSignal): Promise<number> {
    const request = new AbortController();
    const abort = (): void => request.abort();
    stop.addEventListener("abort", abort);
    const deadline = setTimeout(abort, STATUS_TIMEOUT_MS);
    try {
        const res = await fetch(url, { signal: request.signal });
        void res.body?.cancel().catch(() => {});
        return res.status;
    } catch {
        return 0;
    } finally {
        clearTimeout(deadline);
        stop.removeEventListener("abort", abort);
    }
}
