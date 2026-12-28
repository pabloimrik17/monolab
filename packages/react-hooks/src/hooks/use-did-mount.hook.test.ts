import { describe, expect, it } from "vitest";
import { useDidMount, useMount } from "../index.ts";

describe("useDidMount", () => {
    it("is the same function as useMount", () => {
        expect(useDidMount).toBe(useMount);
    });
});
