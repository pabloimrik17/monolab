import type { PortfolioItemConflictError } from "#domain/error/portfolio-item.error.ts";
import type { PortfolioItem } from "#domain/model/portfolio-item.model.ts";
import type { InstrumentNotFoundError } from "@m0n0lab/investlab-catalog";
import type { PersistenceError } from "@m0n0lab/investlab-core";
import type { ResultAsync } from "neverthrow";

// `E` defaults to the server-side failure; HTTP implementations widen it (NotFound, Network, ...).
export interface PortfolioItemRepository<E extends Error = PersistenceError> {
    // Fails with `InstrumentNotFoundError` when the item names an instrument the catalog lacks.
    save: (item: PortfolioItem) => ResultAsync<PortfolioItem, E | InstrumentNotFoundError>;
    findById: (id: string) => ResultAsync<PortfolioItem | null, E>;
    findAll: () => ResultAsync<PortfolioItem[], E>;
    // Optimistic lock: fails with a conflict unless the stored row still carries `expectedUpdatedAt`.
    update: (
        item: PortfolioItem,
        expectedUpdatedAt: Date,
    ) => ResultAsync<PortfolioItem, E | PortfolioItemConflictError>;
    delete: (id: string) => ResultAsync<void, E>;
}
