import { useState, type FC } from "react";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useDidMount } from "./use-did-mount.hook.ts";

describe("useDidMount", () => {
    beforeAll(() => {
        expect(typeof window).toBe("object");
        expect(typeof document).toBe("object");
    });

    interface TestComponentProps {
        onMount: () => void;
    }

    const TestComponent: FC<TestComponentProps> = ({ onMount }) => {
        const [mounted, setMounted] = useState(false);

        useDidMount(() => {
            setMounted(true);
            onMount();
        });

        return <div data-testid="status">{mounted ? "mounted" : "not-mounted"}</div>;
    };

    test("useDidMount executes callback once after mount in real browser", async () => {
        let callCount = 0;
        const onMount = () => {
            callCount++;
        };

        const screen = await render(<TestComponent onMount={onMount} />);

        await expect.element(screen.getByTestId("status")).toHaveTextContent("mounted");
        expect(callCount).toBe(1);
    });

    test("useDidMount with async callback in browser", async () => {
        let isResolved = false;
        const asyncOnMount = async () => {
            await new Promise((resolve) => setTimeout(resolve, 10));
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
