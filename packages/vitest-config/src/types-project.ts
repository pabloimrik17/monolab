import type { Plugin, TestProjectInlineConfiguration } from "vitest/config";

/**
 * The `types` project of a package: type-checks its `*.test-d.ts` files and runs no code.
 * Each package's `tsconfig.test.json` must include them.
 */
export function typesProject(): TestProjectInlineConfiguration {
    return {
        plugins: [keepTypeImports()],
        test: {
            name: "types",
            typecheck: { enabled: true, only: true, tsconfig: "./tsconfig.test.json" },
        },
    };
}

const IMPORT_SOURCE = /^(?:import|export)\s[^"';]*?\sfrom\s+["']([^"']+)["']/gm;

/**
 * `--changed` follows the transformed imports, where `import type` is already erased, so it misses the type tests of
 * an edited type. Repeating each import for its side effects keeps it. Only safe here: this project never runs the code.
 * Unresolvable ones are skipped: types-only subpaths and packages have no runtime file and would fail the run.
 */
function keepTypeImports(): Plugin {
    return {
        name: "m0n0lab:keep-type-imports",
        enforce: "pre",
        transform: {
            filter: { id: /\.tsx?$/ },
            async handler(code, id) {
                const resolved = await Promise.all(
                    Array.from(code.matchAll(IMPORT_SOURCE), async ([, source = ""]) => {
                        const found = await this.resolve(source, id).catch(() => null);
                        return found ? `import "${source}";` : undefined;
                    }),
                );
                const imports = resolved.filter(Boolean);
                return imports.length > 0
                    ? { code: `${code}\n${imports.join("\n")}`, map: null }
                    : undefined;
            },
        },
    };
}
