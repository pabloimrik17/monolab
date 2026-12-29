import { useEffect } from "react";

/**
 * Runs a callback once, after the component mounts, like `componentDidMount`
 * in a class component.
 *
 * The callback may return a promise. If it throws or rejects, the error is
 * logged with `console.error` and does not reach React.
 *
 * @param onMount - Runs once, after the component's first render is committed.
 */
export const useMount = (onMount: () => Promise<void> | void): void => {
    useEffect(() => {
        async function execute(): Promise<void> {
            try {
                await onMount();
            } catch (error) {
                console.error("[useMount] error", error);
            }
        }
        void execute();
    }, []);
};
