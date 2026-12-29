import { useState, type FC } from "react";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useMount } from "./use-mount.hook.ts";

describe("useMount", () => {
    beforeAll(() => {
        expect(typeof window).toBe("object");
        expect(typeof document).toBe("object");
    });

    interface TestComponentProps {
        onMount: () => Promise<void> | void;
    }

    const TestComponent: FC<TestComponentProps> = ({ onMount }) => {
        const [mounted, setMounted] = useState(false);

        useMount(() => {
            setMounted(true);
            void onMount();
        });

        return <div data-testid="status">{mounted ? "mounted" : "not-mounted"}</div>;
    };

    test("useMount executes callback once after mount in real browser", async () => {
        let callCount = 0;
        const onMount = (): void => {
            callCount += 1;
        };

        const screen = await render(<TestComponent onMount={onMount} />);

        await expect.element(screen.getByTestId("status")).toHaveTextContent("mounted");
        expect(callCount).toBe(1);
    });

    test("useMount with async callback in browser", async () => {
        let isResolved = false;
        const asyncOnMount = async (): Promise<void> => {
            await new Promise((resolve) => {
                setTimeout(resolve, 10);
            });
            isResolved = true;
        };

        const screen = await render(<TestComponent onMount={asyncOnMount} />);

        await vi.waitFor(
            () => {
                expect(isResolved).toBe(true);
            },
            { timeout: 100 },
        );

        await expect.element(screen.getByTestId("status")).toHaveTextContent("mounted");
    });
});
