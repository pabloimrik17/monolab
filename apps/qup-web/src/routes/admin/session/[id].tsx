import { useParams } from "@solidjs/router";
import { For, Show } from "solid-js";
import { useViewModel } from "@m0n0lab/solid-clean";
import { OrderCard } from "../../../components/order-card.tsx";
import { container } from "../../../container.ts";
import { TOKENS } from "../../../tokens.ts";
import type { OrderQueueViewModel } from "../../../view-models/order-queue.viewmodel.ts";

export default function OrderQueuePage() {
    const params = useParams<{ id: string }>();

    const vm = useViewModel(() => {
        const instance = container.get<OrderQueueViewModel>(TOKENS.OrderQueueViewModel);
        instance.setSessionId(params.id);
        return instance;
    });

    return (
        // No scroll anchoring: it would hold the next "Start preparing" under the pointer
        // while the started card moves up.
        <main class="min-h-screen bg-stone-50 p-4 pb-28 [overflow-anchor:none]">
            <div class="max-w-2xl mx-auto space-y-6">
                <div class="flex justify-between items-center">
                    <div>
                        <h1 class="text-2xl font-bold text-stone-900">Order Queue</h1>
                        <Show when={vm.session()}>
                            <p class="text-stone-500 text-sm">
                                {vm.session()!.name} — {vm.session()!.code}
                            </p>
                        </Show>
                    </div>
                    <a
                        href="/admin/dashboard"
                        class="px-3 py-2 bg-stone-200 text-stone-700 rounded-md text-sm font-medium hover:bg-stone-300"
                    >
                        Back
                    </a>
                </div>

                {/* The orders can arrive before loading ends; it must not shift them then */}
                <Show when={vm.loading() && !vm.loaded()}>
                    <p class="text-stone-500">Loading...</p>
                </Show>

                <Show when={vm.loaded()}>
                    <section
                        aria-labelledby="preparing-heading"
                        class="flex flex-col gap-6"
                    >
                        <h2
                            id="preparing-heading"
                            class="text-lg leading-7 font-semibold text-stone-800"
                        >
                            Preparing ({vm.preparing().length})
                        </h2>
                        <For each={vm.preparing()}>
                            {(order) => (
                                <OrderCard
                                    order={order}
                                    age={vm.age(order)}
                                >
                                    <div class="flex gap-2 pt-1">
                                        <button
                                            onClick={() => vm.handleUpdateStatus(order.id, "DONE")}
                                            class="flex-1 sm:flex-none px-4 py-2 bg-green-100 text-green-700 rounded-md text-sm font-medium hover:bg-green-200"
                                        >
                                            Mark done
                                        </button>
                                    </div>
                                </OrderCard>
                            )}
                        </For>
                    </section>

                    {/* This title block must stay clearly taller than a button: after "Start
                        preparing" the card moves up by it, away from the pointer */}
                    <section
                        aria-labelledby="pending-heading"
                        class="flex flex-col gap-6 border-t border-stone-200 pt-4"
                    >
                        <h2
                            id="pending-heading"
                            class="text-lg leading-7 font-semibold text-stone-800"
                        >
                            Pending ({vm.pending().length})
                        </h2>
                        <For each={vm.pending()}>
                            {(order) => (
                                <OrderCard
                                    order={order}
                                    age={vm.age(order)}
                                >
                                    <div class="-mx-1 -mb-1 flex scroll-px-[40%] gap-2 overflow-x-auto px-1 pt-1 pb-1">
                                        <button
                                            onClick={() =>
                                                vm.handleUpdateStatus(order.id, "PREPARING")
                                            }
                                            class="flex-1 sm:flex-none px-4 py-2 bg-blue-100 text-blue-700 rounded-md text-sm font-medium hover:bg-blue-200"
                                        >
                                            Start preparing
                                        </button>
                                        {/* The domain only allows cancelling orders not yet started */}
                                        <button
                                            onClick={() => vm.handleCancelOrder(order.id)}
                                            class="px-4 py-2 bg-red-100 text-red-700 rounded-md text-sm font-medium hover:bg-red-200"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </OrderCard>
                            )}
                        </For>
                    </section>

                    <section
                        aria-labelledby="finished-heading"
                        class="border-t border-stone-200 pt-4"
                    >
                        {/* Never rebuilt, so the browser keeps it open across refetches */}
                        <details>
                            <summary class="cursor-pointer rounded-sm text-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-500">
                                <h2
                                    id="finished-heading"
                                    class="inline text-lg leading-7 font-semibold"
                                >
                                    Finished ({vm.finished().length})
                                </h2>
                            </summary>
                            <div class="flex flex-col gap-6 pt-6">
                                <For each={vm.finished()}>
                                    {(order) => <OrderCard order={order} />}
                                </For>
                            </div>
                        </details>
                    </section>
                </Show>
            </div>

            {/* Out of flow so it never shifts the buttons; main's bottom padding clears it */}
            <Show when={vm.error()}>
                <p
                    role="alert"
                    tabindex="0"
                    class="fixed inset-x-4 bottom-4 mx-auto max-h-20 max-w-2xl overflow-y-auto rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm wrap-anywhere text-red-700"
                >
                    {vm.error()}
                </p>
            </Show>
        </main>
    );
}
