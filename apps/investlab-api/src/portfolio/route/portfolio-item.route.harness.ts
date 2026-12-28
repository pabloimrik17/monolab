import { errAsync, okAsync } from "neverthrow";
import { z } from "zod";
import { ApiHarness } from "#core/harness/api.harness.ts";
import { portfolioItemDtoSchema, portfolioItemListDtoSchema } from "@m0n0lab/investlab-portfolio";
import { PORTFOLIO } from "@m0n0lab/investlab-portfolio/server";
import type { PortfolioItem } from "@m0n0lab/investlab-portfolio";
import type {
    PortfolioItemCreateError,
    PortfolioItemDeleteError,
    PortfolioItemList,
    PortfolioItemListError,
    PortfolioItemUpdateError,
} from "@m0n0lab/investlab-portfolio/server";

export class PortfolioItemRouteHarness extends ApiHarness {
    givenItems(list: PortfolioItemList) {
        return this.fake(PORTFOLIO.ItemList, okAsync(list));
    }

    givenListFails(error: PortfolioItemListError) {
        return this.fake(PORTFOLIO.ItemList, errAsync(error));
    }

    givenListThrows(error: Error) {
        return this.fakeThrowing(PORTFOLIO.ItemList, error);
    }

    givenCreateSucceeds(item: PortfolioItem) {
        return this.fake(PORTFOLIO.ItemCreate, okAsync(item));
    }

    givenCreateFails(error: PortfolioItemCreateError) {
        return this.fake(PORTFOLIO.ItemCreate, errAsync(error));
    }

    givenUpdateSucceeds(item: PortfolioItem) {
        return this.fake(PORTFOLIO.ItemUpdate, okAsync(item));
    }

    givenUpdateFails(error: PortfolioItemUpdateError) {
        return this.fake(PORTFOLIO.ItemUpdate, errAsync(error));
    }

    givenDeleteSucceeds() {
        return this.fake(PORTFOLIO.ItemDelete, okAsync(undefined));
    }

    givenDeleteFails(error: PortfolioItemDeleteError) {
        return this.fake(PORTFOLIO.ItemDelete, errAsync(error));
    }

    async listItems() {
        return this.reply(this.request("/portfolio-items"), portfolioItemListDtoSchema);
    }

    async createItem(body: unknown) {
        return this.reply(this.json("/portfolio-items", "POST", body), portfolioItemDtoSchema);
    }

    /** POST with `body` sent as is, for payloads that are not JSON. */
    async createItemFromRaw(body: string) {
        const response = this.request("/portfolio-items", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
        });
        return this.reply(response, portfolioItemDtoSchema);
    }

    /** Sent as `text/plain`, which Hono's JSON validator does not parse. */
    async createItemAsText(body: unknown) {
        const response = this.request("/portfolio-items", {
            method: "POST",
            body: JSON.stringify(body),
        });
        return this.reply(response, portfolioItemDtoSchema);
    }

    async updateItem(id: string, body: unknown) {
        return this.reply(this.json(`/portfolio-items/${id}`, "PUT", body), portfolioItemDtoSchema);
    }

    async deleteItem(id: string) {
        return this.reply(
            this.request(`/portfolio-items/${id}`, { method: "DELETE" }),
            z.undefined(),
        );
    }
}
