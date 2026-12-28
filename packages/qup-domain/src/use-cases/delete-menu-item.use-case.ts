import { inject, injectable } from "inversify";
import { errAsync, type ResultAsync } from "neverthrow";
import { MenuItemNotFoundError as MenuItemNotFoundErrorClass } from "../errors.ts";
import { TOKENS } from "../tokens.ts";
import type { MenuItemNotFoundError, PersistenceError } from "../errors.ts";
import type { MenuItemRepository } from "../ports/menu-item.repository.ts";

@injectable()
export class DeleteMenuItemUseCase {
    constructor(
        @inject(TOKENS.MenuItemRepository) private readonly menuItemRepo: MenuItemRepository,
    ) {}

    execute(id: string): ResultAsync<void, MenuItemNotFoundError | PersistenceError> {
        return this.menuItemRepo
            .findById(id)
            .andThen((menuItem) =>
                menuItem
                    ? this.menuItemRepo.delete(id)
                    : errAsync(new MenuItemNotFoundErrorClass(id)),
            );
    }
}
