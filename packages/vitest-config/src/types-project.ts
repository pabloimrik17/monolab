import type { Plugin, TestProjectInlineConfiguration } from "vitest/config";

const IMPORT_SOURCE = /^(?:import|export)\s[^"';]*?\sfrom\s+["']([^"']+)["']/gm;

/** The one method of Vite's plugin context used here; Vitest does not export the full type. */
interface Resolver {
    resolve: (source: string, importer: string) => Promise<unknown>;
}

const isResolvable = async (
    resolver: Resolver,
    source: string,
    importer: string,
): Promise<boolean> => {
    try {
        return Boolean(await resolver.resolve(source, importer));
    } catch {
        return false;
    }
};

/**
 * `--changed` follows the transformed imports, where `import type` is already erased, so it misses the type tests of
 * an edited type. Repeating each import for its side effects keeps it. Only safe here: this project never runs the code.
 * Unresolvable ones are skipped: types-only subpaths and packages have no runtime file and would fail the run.
 */
const keepTypeImports = (): Plugin => ({
    name: "m0n0lab:keep-type-imports",
    enforce: "pre",
    transform: {
        filter: { id: /\.tsx?$/ },
        async handler(
            this: Resolver,
            code: string,
            id: string,
        ): Promise<{ code: string; map: null } | undefined> {
            const resolved = await Promise.all(
                Array.from(code.matchAll(IMPORT_SOURCE), async ([, source = ""]) =>
                    (await isResolvable(this, source, id)) ? `import "${source}";` : undefined,
                ),
            );
            const imports = resolved.filter(Boolean);
            return imports.length > 0
                ? { code: `${code}\n${imports.join("\n")}`, map: null }
                : undefined;
        },
    },
});

/**
 * The `types` project of a package: type-checks its `*.test-d.ts` files and runs no code.
 * Each package's `tsconfig.test.json` must include them.
 */
export const typesProject = (): TestProjectInlineConfiguration => ({
    plugins: [keepTypeImports()],
    test: {
        name: "types",
        typecheck: { enabled: true, only: true, tsconfig: "./tsconfig.test.json" },
    },
});
