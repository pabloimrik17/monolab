import { describe, expect, it } from "vitest";
import { useDidMount } from "./use-did-mount.hook.ts";
import { useMount } from "./use-mount.hook.ts";

describe("useDidMount", () => {
    it("is the same function as useMount", () => {
        expect(useDidMount).toBe(useMount);
    });
});
