import { describe, expect, it } from "vitest";
import { useUnmount, useWillUnmount } from "../index.ts";

describe("useWillUnmount", () => {
    it("is the same function as useUnmount", () => {
        expect(useWillUnmount).toBe(useUnmount);
    });
});
