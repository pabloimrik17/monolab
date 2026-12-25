import { useEffect } from "react";

/**
 * Runs a callback when the component unmounts, like `componentWillUnmount`
 * in a class component.
 *
 * It is the cleanup of an effect with no dependencies, so it runs once, on
 * unmount, and never on a re-render. The callback may return a promise, which
 * is not awaited.
 *
 * It runs the callback of the first render, so the callback reads the props and
 * state of that render. Read later values through a ref.
 *
 * @param onUnmount - Runs once, when the component unmounts.
 */
export const useUnmount = (onUnmount: () => Promise<void> | void): void => {
    useEffect(() => (): void => void onUnmount(), []);
};
