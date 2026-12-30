import { For, Show } from "solid-js";
import { OrderStatusBadge } from "./order-status-badge.tsx";
import type { OrderDto } from "@m0n0lab/qup-shared";
import type { JSX } from "solid-js";

interface OrderCardProps {
    order: OrderDto;
    /** Shown in place of the status badge. */
    age?: string;
    children?: JSX.Element;
}

export function OrderCard(props: OrderCardProps) {
    return (
        <div class="bg-white rounded-lg shadow p-4 space-y-3">
            <div class="flex flex-wrap justify-end items-center gap-x-2">
                <span class="w-min min-w-0 grow font-medium text-stone-800 wrap-break-word">
                    {props.order.guestName}
                </span>
                <Show
                    when={props.age}
                    fallback={<OrderStatusBadge status={props.order.status} />}
                >
                    {/* Same line box as the badge, never wrapping: equal card height */}
                    <span class="shrink-0 whitespace-nowrap py-0.5 text-xs text-stone-500">
                        {props.age}
                    </span>
                </Show>
            </div>

            <For each={props.order.items}>
                {(item) => (
                    <div class="text-sm text-stone-600">
                        {item.menuItemName} x{item.quantity}
                        <Show when={item.customization}>
                            <span class="text-stone-400"> — {item.customization}</span>
                        </Show>
                    </div>
                )}
            </For>

            <Show when={props.order.notes}>
                <p class="text-xs text-stone-400 italic">{props.order.notes}</p>
            </Show>

            {props.children}
        </div>
    );
}
