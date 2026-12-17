import { inject, injectable } from "inversify";
import { errAsync, type ResultAsync } from "neverthrow";
import { MenuItem } from "../entities/menu-item.ts";
import { TOKENS } from "../tokens.ts";
import type { PersistenceError, ValidationError } from "../errors.ts";
import type { MenuItemRepository } from "../ports/menu-item.repository.ts";
import type { Category } from "../value-objects/category.ts";

@injectable()
export class CreateMenuItemUseCase {
    constructor(
        @inject(TOKENS.MenuItemRepository) private readonly menuItemRepo: MenuItemRepository,
    ) {}

    execute(props: {
        name: string;
        category: Category;
        description?: string;
        available?: boolean;
        sortOrder?: number;
    }): ResultAsync<MenuItem, ValidationError | PersistenceError> {
        const result = MenuItem.create(props);
        return result.isErr() ? errAsync(result.error) : this.menuItemRepo.save(result.value);
    }
}
