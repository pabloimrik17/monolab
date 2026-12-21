import { useEffect } from "react";

/**
 * A React hook that executes a given function only once after the component
 * is mounted, effectively replicating the behavior of the componentDidMount
 * lifecycle method in class-based components.
 *
 * @param {() => Promise<void> | void} onMount - A callback function
 * to be executed once after the component is mounted. This function can
 * optionally return a promise for asynchronous operations.
 *
 * @returns {void}
 */
// eslint-disable-next-line unicorn/consistent-boolean-name -- `useDidMount` is part of this package's published API.
export const useDidMount = (onMount: () => Promise<void> | void): void => {
    useEffect(() => {
        async function execute(): Promise<void> {
            try {
                await onMount();
            } catch (error) {
                console.error("[useDidMount] error", error);
            }
        }
        void execute();
    }, []);
};
