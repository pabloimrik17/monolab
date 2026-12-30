import { describe, expectTypeOf, it } from "vitest";
import { isNonUndefinable, isUndefinable } from "./undefinable.ts";
import type { NonUndefinable, Undefinable } from "./undefinable.ts";

describe("undefinable", () => {
    describe("Undefinable", () => {
        it("should allow T or undefined", () => {
            expectTypeOf<Undefinable<string>>().toEqualTypeOf<string | undefined>();
            expectTypeOf<Undefinable<number>>().toEqualTypeOf<number | undefined>();
            expectTypeOf<Undefinable<boolean>>().toEqualTypeOf<boolean | undefined>();
        });

        it("should work with complex types", () => {
            interface User {
                id: string;
                name: string;
            }
            expectTypeOf<Undefinable<User>>().toEqualTypeOf<User | undefined>();
        });
    });

    describe("NonUndefinable", () => {
        it("should exclude undefined from union types", () => {
            expectTypeOf<NonUndefinable<string | undefined>>().toEqualTypeOf<string>();
            expectTypeOf<NonUndefinable<number | undefined>>().toEqualTypeOf<number>();
        });

        it("should preserve non-undefined types unchanged", () => {
            expectTypeOf<NonUndefinable<string>>().toEqualTypeOf<string>();
            expectTypeOf<NonUndefinable<number>>().toEqualTypeOf<number>();
        });

        it("should work with union types", () => {
            expectTypeOf<NonUndefinable<string | number | undefined>>().toEqualTypeOf<
                string | number
            >();
        });
    });

    describe("isUndefinable", () => {
        it("should narrow type to undefined when true", () => {
            const value: string | undefined = undefined;
            if (isUndefinable(value)) {
                expectTypeOf(value).toEqualTypeOf<undefined>();
            }
        });

        it("should narrow type to non-undefined when false", () => {
            const value: string | undefined = "hello";
            if (!isUndefinable(value)) {
                expectTypeOf(value).toEqualTypeOf<string>();
            }
        });
    });

    describe("isNonUndefinable", () => {
        it("should narrow type to non-undefined when true", () => {
            const value: string | undefined = "hello";
            if (isNonUndefinable(value)) {
                expectTypeOf(value).toEqualTypeOf<string>();
            }
        });

        it("should narrow array filter return type correctly", () => {
            const values: (string | undefined)[] = ["hello", undefined, "world"];
            const filtered = values.filter(isNonUndefinable);
            expectTypeOf(filtered).toEqualTypeOf<string[]>();
        });
    });
});
