import { describe, expectTypeOf, it } from "vitest";
import { useMount, useUnmount } from "./index.ts";

describe("lifecycle hook types", () => {
    it("useMount accepts a synchronous or asynchronous callback and returns void", () => {
        expectTypeOf(useMount).parameters.toEqualTypeOf<[() => Promise<void> | void]>();
        expectTypeOf(useMount).returns.toBeVoid();
    });

    it("useUnmount accepts a synchronous or asynchronous callback and returns void", () => {
        expectTypeOf(useUnmount).parameters.toEqualTypeOf<[() => Promise<void> | void]>();
        expectTypeOf(useUnmount).returns.toBeVoid();
    });
});
