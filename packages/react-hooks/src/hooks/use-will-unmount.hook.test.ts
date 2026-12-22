import { describe, expect, it } from "vitest";
import { useUnmount } from "./use-unmount.hook.ts";
import { useWillUnmount } from "./use-will-unmount.hook.ts";

describe("useWillUnmount", () => {
    it("is the same function as useUnmount", () => {
        expect(useWillUnmount).toBe(useUnmount);
    });
});
