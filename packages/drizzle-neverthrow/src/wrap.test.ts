import { describe, expect, it } from "vitest";
import { wrap, type DrizzlePgDatabase } from "./wrap.ts";

class FakeError extends Error {
    constructor(readonly original: unknown) {
        super("fake");
    }
}

const toError = (cause: unknown) => new FakeError(cause);

const fakeQueries = {
    // eslint-disable-next-line @typescript-eslint/require-await -- stands in for an async Drizzle query; it has nothing to await
    select: async () => [{ id: 1 }, { id: 2 }],
    // eslint-disable-next-line @typescript-eslint/require-await -- stands in for an async Drizzle query; it has nothing to await
    insert: async () => [{ id: 3 }],
    // eslint-disable-next-line @typescript-eslint/require-await -- stands in for an async Drizzle query; it has nothing to await
    update: async () => [{ id: 4 }],
    // eslint-disable-next-line @typescript-eslint/require-await -- stands in for an async Drizzle query; it has nothing to await
    delete: async () => [{ id: 5 }],
};
type FakeQueries = typeof fakeQueries;

const asDatabase = (fake: Partial<FakeQueries>): DrizzlePgDatabase =>
    fake as unknown as DrizzlePgDatabase;
const asFake = (database: unknown): FakeQueries => database as FakeQueries;
const fakeDatabase = asDatabase(fakeQueries);

describe("wrap", () => {
    it("resolves a select to Ok with the rows", async () => {
        const client = wrap(fakeDatabase, { toError });

        const result = await client.select(async (database) => asFake(database).select());

        expect(result._unsafeUnwrap()).toEqual([{ id: 1 }, { id: 2 }]);
    });

    it.each([
        ["insert", [{ id: 3 }]],
        ["update", [{ id: 4 }]],
        ["delete", [{ id: 5 }]],
    ] as const)("resolves %s to Ok with the returned rows", async (operation, rows) => {
        const client = wrap(fakeDatabase, { toError });

        const result = await client[operation](async (database) => asFake(database)[operation]());

        expect(result._unsafeUnwrap()).toEqual(rows);
    });

    it("maps a rejected query through the error factory", async () => {
        const driverError = new Error("connection refused");
        const failingDatabase = asDatabase({
            // eslint-disable-next-line @typescript-eslint/require-await -- stands in for an async Drizzle query; it has nothing to await
            select: async () => {
                throw driverError;
            },
        });
        const client = wrap(failingDatabase, { toError });

        const result = await client.select(async (database) => asFake(database).select());

        const error = result._unsafeUnwrapErr();
        expect(error).toBeInstanceOf(FakeError);
        expect(error.original).toBe(driverError);
    });

    it("maps a callback that throws synchronously through the error factory", async () => {
        const client = wrap(fakeDatabase, { toError });
        const buildError = new Error("bad builder");

        const result = await client.select(() => {
            throw buildError;
        });

        expect(result._unsafeUnwrapErr().original).toBe(buildError);
    });

    it("runs nothing until an operation is called", () => {
        let calls = 0;
        const countingDatabase = asDatabase({
            // eslint-disable-next-line @typescript-eslint/require-await -- stands in for an async Drizzle query; it has nothing to await
            select: async () => {
                calls += 1;
                return [];
            },
        });

        wrap(countingDatabase, { toError });

        expect(calls).toBe(0);
    });
});
