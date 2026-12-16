// @ts-check
import eslint from "@eslint/js";
import vitest from "@vitest/eslint-plugin";
import prettier from "eslint-config-prettier/flat";
import { createConfig as boundariesConfig } from "eslint-plugin-boundaries/config";
import perfectionist from "eslint-plugin-perfectionist";
import reactHooks from "eslint-plugin-react-hooks";
import regexpPlugin from "eslint-plugin-regexp";
import tsdoc from "eslint-plugin-tsdoc";
import unicorn from "eslint-plugin-unicorn";
import globals from "globals";
import tseslint from "typescript-eslint";

// The boundaries plugin resolves imports through `import/resolver`; the TypeScript resolver reads each project's own
// tsconfig `paths`. Absolute paths, because every project runs ESLint from its own directory. Added after
// `createConfig`, which accepts only boundaries settings.
const withTypescriptResolver = (
    config: ReturnType<typeof boundariesConfig>,
    projectRoots: readonly string[],
): ReturnType<typeof boundariesConfig> => ({
    ...config,
    settings: {
        ...config.settings,
        "import/resolver": {
            typescript: {
                project: projectRoots.map((root) => `${import.meta.dirname}/${root}/tsconfig.json`),
                noWarnOnMultipleProjects: true,
            },
        },
    },
});

// `no-restricted-imports` matches the raw specifier. Flat config replaces a rule's options per file, so each file
// group carries its whole list.
type Ban = { regex: string; message: string };
const ban = (regex: string, message: string): Ban => ({ regex, message });
const importBans = (
    files: string[],
    bans: Ban[],
    ignores: string[] = [],
): tseslint.ConfigWithExtends => ({
    files,
    ignores,
    rules: { "no-restricted-imports": ["error", { patterns: bans }] },
});

const investlabLayout: CleanArchitectureOptions = {
    product: "investlab",
    modules: ["catalog", "portfolio", "quotes", "roger"],
    dependsOn: { portfolio: ["catalog"], roger: ["catalog"] },
    projects: [
        "packages/investlab-core",
        "packages/investlab-platform",
        "packages/investlab-catalog",
        "packages/investlab-portfolio",
        "packages/investlab-quotes",
        "packages/investlab-roger",
        "apps/investlab-api",
        "apps/investlab",
    ],
};

// Clean Architecture layout of one product (openspec change clean-architecture-layout, design §13).
type CleanArchitectureOptions = {
    /** Prefix of the product's projects: `packages/<product>-*`, `apps/<product>` and `apps/<product>-*`. */
    product: string;
    /** Module packages (`packages/<product>-<module>`); they also name the app module folders. */
    modules: readonly string[];
    /** Declared edges (ADR 0010): the modules each module may import. Without it, modules never import each other. */
    dependsOn?: Readonly<Record<string, readonly string[]>>;
    /** Roots of the product's projects on the layout (the database package is not one; it gets only its import ban). */
    projects: readonly string[];
};

// A cycle would let two modules import each other (ADR 0010); throwing at load fails every lint run.
const assertAcyclic = (dependsOn: Readonly<Record<string, readonly string[]>>) => {
    const visit = (module: string, path: readonly string[]): void => {
        if (path.includes(module)) {
            const cycle = [...path.slice(path.indexOf(module)), module].join(" → ");
            throw new Error(`cleanArchitectureLint: dependsOn has a cycle: ${cycle}`);
        }
        for (const dependency of dependsOn[module] ?? []) {
            visit(dependency, [...path, module]);
        }
    };
    for (const module of Object.keys(dependsOn)) {
        visit(module, []);
    }
};

const cleanArchitectureLint = (options: CleanArchitectureOptions) => {
    assertAcyclic(options.dependsOn ?? {});
    const layoutProjects = options.projects.map((root) => layoutProject(root, options));
    const outsideLayout = outsideLayoutBans(layoutProjects, options);
    if (layoutProjects.length === 0) {
        return outsideLayout;
    }
    const boundaries = boundariesConfig({
        files: layoutProjects.map(({ root }) => `${root}/src/**/*.{ts,tsx}`),
        settings: {
            "boundaries/root-path": import.meta.dirname,
            "boundaries/legacy-templates": false,
            "boundaries/flag-as-external": { customSourcePatterns: ["@m0n0lab/*"] },
            // Element descriptors match folders only, so a layout element (folder plus suffix) is a file category.
            // With no folder element, a file in no category is unknown and `no-unknown-files` reports it.
            "boundaries/elements": [],
            "boundaries/files": layoutProjects.flatMap((project) =>
                layoutElements[project.kind](options.modules).flatMap((element) =>
                    fileCategories(project, element),
                ),
            ),
        },
        rules: {
            "boundaries/no-unknown-files": "error",
            "boundaries/dependencies": [
                "error",
                {
                    default: "disallow",
                    checkInternals: true,
                    message:
                        "{{from.file.categories}} may not import {{to.file.categories}} (clean architecture layout)",
                    policies: layoutProjects.flatMap((project) =>
                        layoutPolicies[project.kind].map((policy) => scopedPolicy(project, policy)),
                    ),
                },
            ],
        },
    });
    return [
        withTypescriptResolver(
            boundaries,
            layoutProjects.map(({ root }) => root),
        ),
        ...outsideLayout,
        ...layoutProjects.flatMap((project) => layoutImportBans[project.kind](project, options)),
    ];
};

type LayoutKind = "module" | "core" | "platform" | "ui-app" | "api-app";
type LayoutProject = { root: string; kind: LayoutKind };

const layoutProject = (
    root: string,
    { product, modules }: CleanArchitectureOptions,
): LayoutProject => {
    const packageKinds = new Map<string, LayoutKind>([
        [`packages/${product}-core`, "core"],
        [`packages/${product}-platform`, "platform"],
        ...modules.map((module): [string, LayoutKind] => [
            `packages/${product}-${module}`,
            "module",
        ]),
    ]);
    const kind = packageKinds.get(root) ?? appKind(root, product);
    if (!kind) {
        throw new Error(`cleanArchitectureLint: ${root} is not a ${product} project in scope`);
    }
    return { root, kind };
};

const appKind = (root: string, product: string): LayoutKind | undefined => {
    if (root !== `apps/${product}` && !root.startsWith(`apps/${product}-`)) {
        return undefined;
    }
    return root.endsWith("-api") ? "api-app" : "ui-app";
};

const sides = ["server", "client"] as const;
const testSuffixes = [".test", ".legacy.test", ".integration", ".integration-platform", ".test-d"];
const domainKinds = [
    "model",
    "value-object",
    "read-model",
    "event",
    "error",
    "repository",
    "query",
];
const applicationKinds = ["use-case", "port"];
const sideDataKinds = ["repository", "query", "datasource", "mapper"];
const sharedDataKinds = ["dto", "mapper"];
const uiAppKinds = ["page", "component", "hook", "view-model", "form", "mapper", "error"];
const apiAppKinds = ["route", "middleware", "mapper", "error"];
const diModules = { server: "di/server.module", client: "di/{client,browser}.module" };
const sideEntries = { server: "server", client: "{client,browser}" };
// Device code (design §8) is matched by path: the medium in a `data/client/` file name (`ticker-storage.repository`)
// and the platform's medium folder (`client/storage/`). A new medium joins the spec and this list together.
const deviceMedia = ["storage"];
const credentialedSource = "api";
// framework entry files at an app's `src/` root: React Router, Hono, SolidStart and SvelteKit
const appEntryFiles = [
    "index",
    "app",
    "app.d",
    "root",
    "routes",
    "entry",
    "entry-client",
    "entry-server",
    "hooks",
    "middleware",
];
const catchAllFolder = "!(util|utils|lib|helpers|common)";

// Files at `src/<path>` plus optional suffixes; package categories start with the side (`server/data/repository`).
type LayoutElement = { category: string; path: string };

const kindFolders = (category: string, folder: string, kinds: readonly string[]): LayoutElement[] =>
    kinds.map((kind) => ({ category: `${category}/${kind}`, path: `${folder}/${kind}/*.${kind}` }));

// `data/<side>/infra/<medium>/<name>.<role>.ts` and `<side folder>/tokens.ts`
const dataFolders = (side: string, kinds: readonly string[]): LayoutElement[] => [
    ...kindFolders(`${side}/data`, `data/${side}`, kinds),
    { category: `${side}/data/infra`, path: `data/${side}/infra/*/*.*` },
    { category: `${side}/data/tokens`, path: `data/${side}/tokens` },
];

const sharedLayerElements: LayoutElement[] = [
    ...kindFolders("shared/domain", "domain", domainKinds),
    ...dataFolders("shared", sharedDataKinds),
    { category: "shared/entry", path: "index" },
];

// Device categories sit on files that already have a client category, so they never make an off-layout file known.
const deviceCompositions: LayoutElement[] = [
    { category: "device/composition", path: "di/browser.module" },
    { category: "device/composition", path: "browser" },
];

const moduleElements: LayoutElement[] = [
    ...sharedLayerElements,
    { category: "shared/testing/builder", path: "testing/shared/builder/*.builder" },
    { category: "shared/testing/entry", path: "testing" },
    ...sides.flatMap((side) => [
        ...kindFolders(`${side}/application`, `application/${side}`, applicationKinds),
        { category: `${side}/application/tokens`, path: `application/${side}/tokens` },
        ...dataFolders(side, sideDataKinds),
        { category: `${side}/di`, path: diModules[side] },
        { category: `${side}/testing`, path: `testing/${side}/{given,vitest-*}` },
        { category: `${side}/entry`, path: sideEntries[side] },
    ]),
    // tables also stay `server/data/infra`; `./server` exports them for dependants' foreign keys (ADR 0010)
    { category: "server/data/table", path: "data/server/infra/db/*.table" },
    // and these mappers, so dependants rebuild a joined row or a listed DTO without a copy (ADR 0010)
    { category: "server/data/table-mapper", path: "data/server/mapper/*-pg.mapper" },
    { category: "client/data/dto-mapper", path: "data/client/mapper/*-dto.mapper" },
    ...deviceCompositions,
    ...sideDataKinds.flatMap((kind) => [
        ...deviceMedia.map((medium) => ({
            category: "device/adapter",
            path: `data/client/${kind}/*-${medium}.${kind}`,
        })),
        { category: "credentialed", path: `data/client/${kind}/*-${credentialedSource}.${kind}` },
    ]),
];

const platformElements: LayoutElement[] = [
    ...["shared", ...sides].flatMap((side) => [
        { category: `${side}/medium`, path: `${side}/${catchAllFolder}/*` },
        { category: `${side}/tokens`, path: `${side}/tokens` },
    ]),
    ...sides.map((side) => ({ category: `${side}/di`, path: diModules[side] })),
    { category: "shared/entry", path: "index" },
    ...sides.map((side) => ({ category: `${side}/entry`, path: sideEntries[side] })),
    ...deviceCompositions,
    ...deviceMedia.map((medium) => ({ category: "device/medium", path: `client/${medium}/*` })),
];

const appElements = (kinds: readonly string[], modules: readonly string[]): LayoutElement[] => [
    ...modules.flatMap((module) => [
        ...kinds.map((kind) => ({
            category: `module/${kind}`,
            path: `${module}/${kind}/*.${kind}`,
        })),
        { category: "module/di", path: `${module}/di/${module}.module` },
    ]),
    ...kindFolders("core", "core", [...kinds, "harness"]),
    { category: "di", path: "di/container" },
    { category: "routes", path: "routes/**/*" },
    { category: "entry", path: `{${appEntryFiles.join(",")}}` },
];

const layoutElements: Record<LayoutKind, (modules: readonly string[]) => LayoutElement[]> = {
    core: () => sharedLayerElements,
    module: () => moduleElements,
    platform: () => platformElements,
    "ui-app": (modules) => appElements(uiAppKinds, modules),
    "api-app": (modules) => appElements(apiAppKinds, modules),
};

// The element's own category, plus `test`, `harness` and `framework/<side>` on the same folder and suffix, so these
// file categories never make an off-layout file known. Harnesses and `.server`/`.client` suffixes exist in apps only.
const fileCategories = ({ root, kind }: LayoutProject, { category, path }: LayoutElement) => {
    const file = `${root}/src/${path}`;
    return kind.endsWith("-app")
        ? appFileCategories(file, category)
        : packageFileCategories(file, category);
};

const extension = ".{ts,tsx}";
const optional = (suffixes: readonly string[]) => `{,${suffixes.join(",")}}`;
const oneOf = (suffixes: readonly string[]) => `{${suffixes.join(",")}}`;

const packageFileCategories = (file: string, category: string) => [
    { category, pattern: `${file}${optional(testSuffixes)}${extension}` },
    { category: "test", pattern: `${file}${oneOf(testSuffixes)}${extension}` },
];

const appFileCategories = (file: string, category: string) => {
    const anySide = `${file}${optional([".server", ".client"])}`;
    return [
        { category, pattern: `${anySide}${optional([...testSuffixes, ".harness"])}${extension}` },
        { category: "test", pattern: `${anySide}${oneOf(testSuffixes)}${extension}` },
        { category: "harness", pattern: `${anySide}.harness${extension}` },
        ...sides.map((side) => ({
            category: `framework/${side}`,
            pattern: `${file}.${side}${optional(testSuffixes)}${extension}`,
        })),
    ];
};

// A file category pattern, or every pattern in `allOf` for files in several categories (`test` and a side).
type Categories = string | { allOf: string[]; noneOf?: string[] };
type LayoutPolicy =
    | { from: Categories; allow: string[] }
    | { from: Categories; disallow: Categories | string[]; message: string };

const allow = (from: Categories, to: string[]): LayoutPolicy => ({ from, allow: to });
const disallow = (from: Categories, to: Categories | string[], message: string): LayoutPolicy => ({
    from,
    disallow: to,
    message,
});

// The last matching policy wins, so these disallows override any allow above them.
const sideRules = [
    disallow("server/**", ["client/**"], "server code never imports client code"),
    disallow("client/**", ["server/**"], "client code never imports server code"),
    disallow("shared/**", ["{server,client}/**"], "shared code imports only shared code"),
];

// Device compositions hold no credentialed code (design §8); their tests may reach further.
const deviceComposition = { allOf: ["device/composition"], noneOf: ["test"] };
const clientEntryWithoutDevice = disallow(
    { allOf: ["client/entry"], noneOf: ["device/composition", "test"] },
    ["device/composition"],
    "client.ts never imports a device module",
);

// Dependency direction: domain ← application ← data, and `di/` composes its side.
const sharedLayerPolicies = [
    allow("shared/domain/**", ["shared/domain/**"]),
    allow("shared/data/**", ["shared/domain/**", "shared/data/**"]),
    allow("shared/entry", ["shared/domain/**", "shared/data/**"]),
];

const modulePolicies = [
    ...sharedLayerPolicies,
    allow("shared/testing/builder", ["shared/domain/**", "shared/testing/builder"]),
    allow("shared/testing/entry", ["shared/testing/builder"]),
    allow({ allOf: ["test", "shared/**"] }, ["shared/testing/builder"]),
    ...sides.flatMap((side) => [
        allow(`${side}/application/**`, ["shared/domain/**", `${side}/application/**`]),
        allow(`${side}/data/**`, [
            "shared/{domain,data}/**",
            `${side}/application/port`,
            `${side}/data/**`,
        ]),
        allow(`${side}/di`, ["shared/{domain,data}/**", `${side}/{application,data}/**`]),
        allow(`${side}/testing`, [
            "shared/{domain,data}/**",
            "shared/testing/builder",
            `${side}/{application,data}/**`,
            `${side}/{di,testing}`,
        ]),
        allow(`${side}/entry`, ["shared/domain/**", `${side}/application/**`, `${side}/di`]),
        allow({ allOf: ["test", `${side}/**`] }, [
            "shared/testing/builder",
            `${side}/{di,testing}`,
        ]),
    ]),
    allow("server/entry", ["server/data/table", "server/data/table-mapper"]),
    allow("client/entry", ["client/data/dto-mapper"]),
    ...sideRules,
    // a test imports the repository it tests
    disallow(
        { allOf: ["*/data/repository"], noneOf: ["test"] },
        ["*/data/repository"],
        "a repository never imports another repository; a use case coordinates aggregates",
    ),
    disallow(
        deviceComposition,
        { allOf: ["client/data/**"], noneOf: ["device/adapter"] },
        "a device composition takes from data/client/ only device adapters (storage)",
    ),
    disallow(
        deviceComposition,
        { allOf: ["client/di"], noneOf: ["device/composition"] },
        "a device composition never imports the credentialed client module",
    ),
    disallow(
        { allOf: ["device/adapter"], noneOf: ["test"] },
        ["credentialed"],
        "a device adapter never imports an api file",
    ),
    clientEntryWithoutDevice,
];

// Side entries export only their side; `index.ts` alone exports `shared/` code.
const platformPolicies = [
    allow("shared/{medium,tokens,entry}", ["shared/{medium,tokens}"]),
    ...sides.flatMap((side) => [
        allow(`${side}/{medium,tokens,di}`, [`${side}/{medium,tokens}`, "shared/{medium,tokens}"]),
        allow(`${side}/entry`, [`${side}/{medium,tokens,di}`]),
        allow({ allOf: ["test", `${side}/**`] }, [`${side}/di`]),
    ]),
    ...sideRules,
    disallow(
        deviceComposition,
        { allOf: ["client/**"], noneOf: ["device/**"] },
        "a device composition imports only shared/ and client/storage/",
    ),
    clientEntryWithoutDevice,
];

const appPolicies = [
    allow("module/**", ["module/**", "core/**", "di"]),
    allow("core/**", ["core/**", "di"]),
    allow("di", ["module/**", "core/**", "di"]),
    allow("routes", ["module/**", "core/**", "di"]),
    // a route test imports its route; routes never import each other
    allow({ allOf: ["test", "routes"] }, ["routes"]),
    allow("entry", ["**"]),
    // a harness boots the app entry it drives
    allow("{harness,core/harness}", ["entry", "routes", "module/**", "core/**", "di"]),
    disallow("core/**", ["module/**"], "core/ never imports a module"),
    disallow("framework/client", ["framework/server"], ".client files never import .server files"),
    disallow("framework/server", ["framework/client"], ".server files never import .client files"),
];

const layoutPolicies: Record<LayoutKind, LayoutPolicy[]> = {
    core: [...sharedLayerPolicies, ...sideRules],
    module: modulePolicies,
    platform: platformPolicies,
    "ui-app": appPolicies,
    "api-app": appPolicies,
};

// Both ends of every policy stay inside the project; a local import into another project matches no policy.
const scopedPolicy = ({ root }: LayoutProject, policy: LayoutPolicy) => {
    const inProject = (categories: Categories | string[]) => ({
        file: { path: `${root}/**`, categories },
    });
    return "allow" in policy
        ? { from: inProject(policy.from), allow: { to: inProject(policy.allow) } }
        : {
              from: inProject(policy.from),
              disallow: { to: inProject(policy.disallow) },
              message: policy.message,
          };
};

// The folder bans join every group, because each file keeps the options of the last group that matches it.
const parentFolder = ban(
    "(^|/)\\.\\.(/|$)",
    "import another folder through its # alias, never through ../",
);
// `./+types/` holds React Router's generated route types.
const subFolder = ban(
    "^\\./(?!\\+types/)[^/]+/",
    "import a subfolder through its # alias; ./ is for the same folder only",
);
const layoutGroup = (files: string[], bans: Ban[], ignores: string[] = []) =>
    importBans(files, [...bans, parentFolder, subFolder], ignores);

const productBans = (product: string) => {
    const ours = `^@m0n0lab/${product}-`;
    const opposite = { server: ["client", "browser"], client: ["server"] } as const;
    return {
        packages: (names: readonly string[], message: string) =>
            ban(`${ours}(${names.join("|")})(/|$)`, message),
        // bans every entry of `names` except `.` and `entries`
        otherEntries: (names: readonly string[], entries: readonly string[]) => {
            const allowed = entries.length > 0 ? `(/(${entries.join("|")}))?` : "";
            const listed = new Intl.ListFormat("en", { type: "disjunction" }).format(
                [".", ...entries.map((entry) => `./${entry}`)].map((entry) => `\`${entry}\``),
            );
            return ban(
                `${ours}(${names.join("|")})(?=/|$)(?!${allowed}$)`,
                `a declared module is imported here only through its ${listed} entry`,
            );
        },
        otherSide: (side: (typeof sides)[number]) =>
            ban(
                `${ours}[a-z-]+/(${opposite[side].join("|")})(/|$)`,
                `${side} code never imports a ${opposite[side].map((entry) => `./${entry}`).join(" or ")} entry`,
            ),
        anySide: ban(
            `${ours}[a-z-]+/(server|client|browser)(/|$)`,
            "side-neutral code never imports a ./server, ./client or ./browser entry",
        ),
        testingEntry: ban(
            `${ours}[a-z-]+/testing$`,
            "only test files and harnesses import a `./testing` entry",
        ),
        browserEntry: ban(
            `${ours}[a-z-]+/browser$`,
            "only compositions import a `./browser` entry: a package's di/ and testing/, an app's src/di/",
        ),
        devicePlatform: ban(
            `${ours}platform/client$`,
            "device code takes platform pieces from its side-free `.` entry, never the credentialed `./client`",
        ),
        infra: ban(
            "^(pg|drizzle-orm|ioredis|msw|varlock)(/|$)",
            "domain, application and shared code depend on ports; infrastructure lives in data/<side>",
        ),
        platformOrDb: ban(
            `${ours}(platform|database)(/|$)`,
            "only data/<side>, di/ and side test support import the platform or the database",
        ),
        database: ban(`${ours}database(/|$)`, "only server code imports the database package"),
        serverEntry: ban(
            `${ours}[a-z-]+/server$|${ours}database(/|$)`,
            "the web imports `.` and `./client` entries only",
        ),
        clientEntry: ban(
            `${ours}[a-z-]+/(client|browser)$`,
            "the API imports `.` and `./server` entries only",
        ),
        webClientEntry: ban(
            `${ours}[a-z-]+/client$`,
            "import `./client` entries from `src/routes/` and `src/di/container.server.ts` only",
        ),
        webBrowserEntry: ban(
            `${ours}[a-z-]+/browser$`,
            "import `./browser` entries from `src/di/container.client.ts` only",
        ),
    };
};

type LayoutBans = (
    project: LayoutProject,
    options: CleanArchitectureOptions,
) => tseslint.ConfigWithExtends[];

const coreBans: LayoutBans = ({ root }, { product }) => [
    layoutGroup(
        [`${root}/src/**`],
        [ban(`^@m0n0lab/${product}-`, `the core package imports no other ${product} package`)],
    ),
];

const platformBans: LayoutBans = ({ root }, { product, modules }) => {
    const src = `${root}/src`;
    const bans = productBans(product);
    const notModules = bans.packages(
        ["database", ...modules],
        `the platform imports only @m0n0lab/${product}-core`,
    );
    return [
        layoutGroup([`${src}/shared/**`, `${src}/index.ts`], [notModules, bans.anySide]),
        ...sides.flatMap((side) => {
            // server code already bans `./browser` as the other side
            const notComposition = side === "client" ? [bans.browserEntry] : [];
            return [
                layoutGroup(
                    [`${src}/${side}/**`, `${src}/${sideEntries[side]}.ts`],
                    [notModules, bans.otherSide(side), ...notComposition],
                ),
                layoutGroup([`${src}/${diModules[side]}.*`], [notModules, bans.otherSide(side)]),
            ];
        }),
    ];
};

const moduleBans: LayoutBans = ({ root }, { product, modules, dependsOn = {} }) => {
    const src = `${root}/src`;
    const bans = productBans(product);
    const self = root.slice(`packages/${product}-`.length);
    const dependencies = dependsOn[self] ?? [];
    const undeclared = bans.packages(
        modules.filter((other) => other !== self && !dependencies.includes(other)),
        "a business module imports another only along an edge declared in dependsOn",
    );
    const testsAndHarnesses = [
        `${src}/**/*${oneOf(testSuffixes)}${extension}`,
        `${src}/testing/**`,
    ];
    // `entries`: the dependencies' entries this folder may import besides `.`. Tests and harnesses also get `./testing`;
    // the twin group takes it back from the other files.
    const group = (
        files: string[],
        entries: readonly string[],
        list: Ban[],
        ignores: string[] = [],
    ) =>
        dependencies.length === 0
            ? [layoutGroup(files, [undeclared, ...list], ignores)]
            : [
                  layoutGroup(
                      files,
                      [
                          undeclared,
                          bans.otherEntries(dependencies, [...entries, "testing"]),
                          ...list,
                      ],
                      ignores,
                  ),
                  layoutGroup(
                      files,
                      [undeclared, bans.otherEntries(dependencies, entries), ...list],
                      [...ignores, ...testsAndHarnesses],
                  ),
              ];
    const sideNeutral = [
        `${src}/domain/**`,
        `${src}/data/shared/**`,
        `${src}/index.ts`,
        `${src}/testing/shared/**`,
        `${src}/testing.ts`,
    ];
    return [
        ...group(sideNeutral, [], [bans.infra, bans.platformOrDb, bans.anySide]),
        ...sides.flatMap((side) => {
            const clientDb = side === "client" ? [bans.database] : [];
            // server code already bans `./browser` as the other side
            const notComposition = side === "client" ? [bans.browserEntry] : [];
            const useCaseTests = `${src}/application/${side}/**/*.integration.ts`;
            const testLibraries = ban(
                "^(drizzle-orm|varlock)(/|$)",
                "use-case tests use the module container, raw pg/ioredis and a constant Config",
            );
            return [
                ...group(
                    [`${src}/application/${side}/**`],
                    [side],
                    [bans.infra, bans.platformOrDb, bans.otherSide(side), ...notComposition],
                    [useCaseTests],
                ),
                ...group(
                    [useCaseTests],
                    [side],
                    [testLibraries, bans.otherSide(side), ...clientDb, ...notComposition],
                ),
                ...group(
                    [`${src}/testing/${side}/**`],
                    [side],
                    [testLibraries, bans.otherSide(side), ...clientDb],
                ),
                ...group(
                    [`${src}/data/${side}/**`],
                    [side],
                    [bans.otherSide(side), ...clientDb, ...notComposition],
                ),
                ...group(
                    [`${src}/${diModules[side]}.*`],
                    [side],
                    [bans.otherSide(side), ...clientDb],
                ),
                ...group(
                    [`${src}/${sideEntries[side]}.ts`],
                    [side],
                    [bans.platformOrDb, bans.otherSide(side), ...notComposition],
                ),
            ];
        }),
        // Device code, after the client groups so these lists win; a dependency's `./client` carries the API client.
        ...group(
            deviceMedia.map((medium) => `${src}/data/client/*/*-${medium}.*`),
            [],
            [bans.otherSide("client"), bans.database, bans.browserEntry, bans.devicePlatform],
        ),
        ...group(
            [`${src}/di/browser.module.*`],
            [],
            [bans.otherSide("client"), bans.database, bans.devicePlatform],
        ),
        ...group(
            [`${src}/browser.ts`],
            [],
            [bans.platformOrDb, bans.otherSide("client"), bans.browserEntry],
        ),
    ];
};

// Test files and harnesses (design §12): the only app files that may import a package's `./testing` entry.
const appTestFiles = (src: string) => [
    `${src}/**/*${oneOf(testSuffixes)}${extension}`,
    `${src}/**/*.harness${extension}`,
    `${src}/core/harness/**`,
];

// A group for every app file, and its twin that adds the `./testing` ban to the files that are not tests.
const withTestingBan = (
    src: string,
    files: string[],
    bans: Ban[],
    testingEntry: Ban,
    ignores: string[] = [],
) => [
    layoutGroup(files, bans, ignores),
    layoutGroup(files, [...bans, testingEntry], [...ignores, ...appTestFiles(src)]),
];

const uiAppBans: LayoutBans = ({ root }, { product }) => {
    const src = `${root}/src`;
    const bans = productBans(product);
    const clientEntryFiles = [
        `${src}/routes/**`,
        `${src}/di/container.server.*`,
        `${src}/**/*.harness${extension}`,
        `${src}/core/harness/**`,
    ];
    const browserEntryFiles = [`${src}/di/container.client.*`];
    const twin = (files: string[], list: Ban[], ignores: string[] = []) =>
        withTestingBan(src, files, list, bans.testingEntry, ignores);
    return [
        ...twin(
            [`${src}/**`],
            [bans.serverEntry, bans.webClientEntry, bans.webBrowserEntry],
            [...clientEntryFiles, ...browserEntryFiles],
        ),
        ...twin(clientEntryFiles, [bans.serverEntry, bans.webBrowserEntry]),
        ...twin(browserEntryFiles, [bans.serverEntry, bans.webClientEntry]),
    ];
};

const apiAppBans: LayoutBans = ({ root }, { product }) => {
    const bans = productBans(product);
    return withTestingBan(`${root}/src`, [`${root}/src/**`], [bans.clientEntry], bans.testingEntry);
};

const layoutImportBans: Record<LayoutKind, LayoutBans> = {
    core: coreBans,
    module: moduleBans,
    platform: platformBans,
    "ui-app": uiAppBans,
    "api-app": apiAppBans,
};

// Package-specifier rules outside the layout: the database package is exempt from it, and the apps' tool configs sit
// outside `src/`, so the layout's folder bans do not apply.
const outsideLayoutBans = (
    layoutProjects: LayoutProject[],
    { product }: CleanArchitectureOptions,
) => {
    const bans = productBans(product);
    const appBans: Partial<Record<LayoutKind, Ban[]>> = {
        "ui-app": [bans.serverEntry, bans.webClientEntry, bans.webBrowserEntry],
        "api-app": [bans.clientEntry],
    };
    return [
        importBans(
            [`packages/${product}-database/src/**`],
            [
                ban(
                    `^@m0n0lab/${product}-`,
                    `the database package imports no other ${product} package`,
                ),
            ],
        ),
        ...layoutProjects.flatMap(({ root, kind }) => {
            const list = appBans[kind];
            return list ? [importBans([`${root}/**`], list, [`${root}/src/**`])] : [];
        }),
    ];
};

const typeScriptFiles = ["**/*.{ts,tsx,mts,cts}"];
const javaScriptFiles = ["**/*.{js,jsx,mjs,cjs}"];
const reactFiles = ["apps/investlab/**", "packages/react-clean/**", "packages/react-hooks/**"];
const newRuntimeFiles = ["claude-plugins/**", "**/*.mjs", "**/scripts/**"];
const testFiles = [
    "**/*.{test,spec,integration,integration-platform,browser,harness,mock,stories,test-d,spike}.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "**/{__tests__,__spikes__,mock,mocks,test,tests,e2e,testing,fixtures}/**",
    "**/vitest-*setup*.{ts,mts,js,mjs}",
    "**/*-fixtures.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
];
const toolingConfigs = {
    "tsconfig.node.json": ["*.config.ts"],
    "apps/investlab/tsconfig.node.json": ["apps/investlab/*.config.ts"],
    "apps/green-beard/tsconfig.node.json": ["apps/green-beard/vitest.config.ts"],
};
const lintOnlyProjectFiles = [
    "packages/{drizzle-neverthrow,http-client,qup-domain,react-clean,react-hooks,solid-clean,ts-types}/src/**/*.{test,test-d,spec,integration}.{ts,tsx}",
];

const atError = (rules: Partial<Record<string, unknown>> = {}) =>
    Object.fromEntries(
        Object.entries(rules).map(([name, value]) => {
            const [level, ...options] = [value].flat();
            return [name, level === "off" || level === 0 ? "off" : ["error", ...options]];
        }),
    ) as tseslint.ConfigWithExtends["rules"];

export default tseslint.config(
    {
        ignores: [
            "**/dist/**",
            "**/out-tsc/**",
            "**/node_modules/**",
            "**/coverage/**",
            "**/html/**",
            "**/reports/**",
            "openspec/**",
            ".agent/**",
            ".agents/**",
            ".claude/**",
            ".codex/**",
            ".junie/**",
            ".opencode/**",
            "**/CHANGELOG.md",
            "**/CLAUDE.md",
            "**/AGENTS.md",
            "**/build/**",
            "**/.react-router/**",
            "**/.vinxi/**",
            "**/.output/**",
            "**/.nx/**",
            "**/.svelte-kit/**",
            "**/.vercel/**",
            "**/.expect/**",
        ],
    },
    eslint.configs.recommended,
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,
    regexpPlugin.configs["flat/recommended"],
    unicorn.configs.recommended,
    { files: reactFiles, ...reactHooks.configs.flat["recommended-latest"] },
    {
        files: ["**/*.cjs", "**/*.mjs", "**/*.config.{js,ts,cjs,mjs}"],
        languageOptions: {
            ecmaVersion: 2025,
            globals: {
                ...globals.node,
            },
        },
    },
    {
        files: typeScriptFiles,
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    ...Object.entries(toolingConfigs).map(([project, files]) => ({
        files,
        languageOptions: { parserOptions: { projectService: false, project } },
    })),
    {
        files: lintOnlyProjectFiles,
        languageOptions: {
            parserOptions: { projectService: false, project: "tsconfig.eslint.json" },
        },
    },
    {
        plugins: { perfectionist },
        rules: {
            "array-callback-return": "error",
            "arrow-body-style": "error",
            "default-case": "error",
            "default-case-last": "error",
            eqeqeq: "error",
            "func-names": ["error", "as-needed"],
            "id-denylist": ["error", "e", "cb", "callback", "fn", "aux", "temp"],
            "id-length": [
                "error",
                {
                    exceptionPatterns: [],
                    exceptions: [
                        "i",
                        "j",
                        "k",
                        "id",
                        "Id",
                        "it",
                        "t",
                        "z",
                        "to",
                        "_",
                        "at",
                        "ms",
                        "vm",
                        "ui",
                        "io",
                        "db",
                        "qa",
                        "on",
                        "ok",
                        "of",
                        "in",
                        "ID",
                        "x",
                        "y",
                        "a",
                        "b",
                    ],
                    min: 3,
                    properties: "never",
                    max: 40,
                },
            ],
            "max-classes-per-file": ["error", { max: 8 }],
            "max-depth": "error",
            "max-lines": ["error", { max: 650 }],
            "max-lines-per-function": ["error", { max: 700 }],
            "max-nested-callbacks": ["error", { max: 4 }],
            "max-params": ["error", { max: 10 }],
            "no-alert": "error",
            "no-array-constructor": "error",
            "no-bitwise": "error",
            "no-caller": "error",
            "no-constant-binary-expression": ["error", { checkRelationalComparisons: true }],
            "no-constructor-return": "error",
            "no-else-return": "error",
            "no-eq-null": "error",
            "no-eval": "error",
            "no-extra-bind": "error",
            "no-implicit-coercion": [
                "error",
                {
                    allow: [],
                    boolean: false,
                    disallowTemplateShorthand: false,
                    number: true,
                    string: true,
                },
            ],
            "no-iterator": "error",
            "no-lonely-if": "error",
            "no-loop-func": "error",
            "no-multi-assign": "error",
            "no-multi-str": "error",
            "no-negated-condition": "error",
            "no-nested-ternary": "error",
            "no-new-wrappers": "error",
            "no-plusplus": ["error", { allowForLoopAfterthoughts: true }],
            "no-return-assign": "error",
            "no-script-url": "error",
            "no-self-compare": "error",
            "no-unassigned-vars": "error",
            "no-unneeded-ternary": "error",
            "no-unreachable-loop": "error",
            "no-useless-assignment": "error",
            "no-useless-call": "error",
            "no-useless-concat": "error",
            "no-useless-return": "error",
            "no-var": "error",
            "prefer-arrow-callback": "error",
            "prefer-const": "error",
            "prefer-exponentiation-operator": "error",
            "prefer-object-has-own": "error",
            "prefer-object-spread": "error",
            "prefer-promise-reject-errors": "error",
            "prefer-rest-params": "error",
            "prefer-spread": "error",
            "prefer-template": "error",
            "preserve-caught-error": "error",
            // Revisit when a slow loop shows up.
            "no-await-in-loop": "off",
            // Revisit when it understands callbacks.
            "no-unmodified-loop-condition": "off",

            "@typescript-eslint/consistent-type-exports": "error",
            "@typescript-eslint/consistent-type-imports": "error",
            "@typescript-eslint/default-param-last": "error",
            "@typescript-eslint/explicit-function-return-type": "error",
            "@typescript-eslint/method-signature-style": ["error", "property"],
            "@typescript-eslint/no-import-type-side-effects": "error",
            "@typescript-eslint/no-magic-numbers": [
                "error",
                {
                    detectObjects: false,
                    enforceConst: true,
                    ignore: [-1, 0, 1],
                    ignoreArrayIndexes: true,
                    ignoreEnums: true,
                    ignoreNumericLiteralTypes: true,
                    ignoreReadonlyClassProperties: true,
                    ignoreTypeIndexes: false,
                    ignoreDefaultValues: false,
                    ignoreClassFieldInitialValues: false,
                },
            ],
            "@typescript-eslint/no-shadow": "error",
            "@typescript-eslint/no-use-before-define": "error",
            "@typescript-eslint/no-useless-empty-export": "error",
            "@typescript-eslint/promise-function-async": "error",
            "@typescript-eslint/require-array-sort-compare": "error",
            "@typescript-eslint/strict-void-return": "error",
            "@typescript-eslint/switch-exhaustiveness-check": "error",
            "@typescript-eslint/ban-ts-comment": [
                "error",
                { "ts-expect-error": "allow-with-description" },
            ],
            "@typescript-eslint/dot-notation": [
                "error",
                { allowIndexSignaturePropertyAccess: true },
            ],
            "@typescript-eslint/no-invalid-void-type": ["error", { allowAsThisParameter: true }],
            "@typescript-eslint/no-unused-expressions": [
                "error",
                { allowShortCircuit: false, allowTaggedTemplates: false, allowTernary: true },
            ],
            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    enableAutofixRemoval: { imports: true },
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_",
                },
            ],
            "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
            // Revisit when source files may use `!`.
            "@typescript-eslint/non-nullable-type-assertion-style": "off",

            "unicorn/comment-content": [
                "error",
                { checkUniformCase: false, ignore: [String.raw`\bapplications?\b`] },
            ],
            "unicorn/consistent-class-member-order": [
                "error",
                {
                    order: [
                        "static-field",
                        "static-block",
                        "static-method",
                        "private-field",
                        "public-field",
                        "constructor",
                        "public-method",
                        "private-method",
                    ],
                },
            ],
            "unicorn/filename-case": "error",
            "unicorn/consistent-destructuring": "error",
            "unicorn/consistent-function-style": "error",
            "unicorn/custom-error-definition": "error",
            "unicorn/id-match": "error",
            "unicorn/no-array-front-mutation": "error",
            "unicorn/no-async-promise-finally": "error",
            "unicorn/no-caught-error-message-rewrite": "error",
            "unicorn/no-invalid-file-input-accept": "error",
            "unicorn/no-missing-local-resource": "error",
            "unicorn/no-repeated-call-wrappers": "error",
            "unicorn/no-two-element-array-literal-loop": "error",
            "unicorn/no-unnecessary-default-arguments": "error",
            "unicorn/no-unreadable-new-expression": "error",
            "unicorn/no-unsafe-dom-html": "error",
            "unicorn/no-unused-properties": "error",
            "unicorn/prefer-dispose": "error",
            "unicorn/prefer-import-meta-properties": "error",
            "unicorn/prefer-json-import": "error",
            "unicorn/prefer-short-arrow-method": "error",
            "unicorn/require-post-message-target-origin": "error",
            "unicorn/string-content": "error",
            "unicorn/try-complexity": "error",
            "unicorn/name-replacements": [
                "error",
                {
                    replacements: {
                        acc: { accumulator: false },
                        arg: { argument: false },
                        args: { arguments: false },
                        ctx: { context: false },
                        doc: { document: false, documentation: false },
                        docs: { documents: false },
                        env: { environment: false },
                        envs: { environments: false },
                        err: { error: false },
                        fn: { function: false },
                        func: { function: false },
                        i: { index: false },
                        param: { parameter: false },
                        params: { parameters: false },
                        prod: { production: false },
                        prop: { property: false },
                        props: { properties: false },
                        ref: { reference: false },
                        src: { source: false },
                    },
                },
            ],
            "unicorn/no-keyword-prefix": [
                "error",
                { disallowedPrefixes: ["new"], checkProperties: false },
            ],
            "unicorn/no-useless-undefined": ["error", { checkArrowFunctionBody: false }],
            "unicorn/prefer-export-from": ["error", { checkUsedVariables: false }],
            "unicorn/single-line-block-comment-style": ["error", "single-line"],
            // Revisit when agentic-task-94tg is done.
            "unicorn/no-barrel-files": "off",
            // Revisit when `arrow-body-style` is dropped.
            "unicorn/consistent-arrow-return-style": "off",
            // Revisit when we want `is` or `has` in every name.
            "unicorn/consistent-boolean-name": "off",
            // Revisit when we drop `eslint-config-prettier`.
            "unicorn/empty-brace-spaces": "off",
            // Revisit when oxfmt re-indents comments without asterisks.
            "unicorn/no-asterisk-prefix-in-documentation-comments": "off",
            // Revisit when its fix respects separate sentences.
            "unicorn/no-manually-wrapped-comments": "off",
            // Revisit when oxfmt keeps the parentheses.
            "unicorn/no-nested-ternary": "off",
            // Revisit when our APIs stop using `null`.
            "unicorn/no-null": "off",
            // Revisit when oxfmt lets us choose.
            "unicorn/number-literal-case": "off",
            // Revisit when TypeScript includes it.
            "unicorn/prefer-iterator-concat": "off",
            // Revisit when it reads types.
            "unicorn/require-array-sort-compare": "off",
            // Revisit when we want one style for optional loop sources.
            "unicorn/iteration-fallback-style": "off",
            // Revisit when we drop `eslint-config-prettier`.
            "unicorn/template-indent": "off",
            // Revisit when every engine we target has `Temporal`.
            "unicorn/prefer-temporal": "off",
            // Revisit when every engine we target has `Error.isError`.
            "unicorn/prefer-error-is-error": "off",
            // Revisit when every engine we target has `RegExp.escape`.
            "unicorn/prefer-regexp-escape": "off",
            // Revisit when every engine we target has `toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
            // Revisit when every engine we target has `toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",

            ...atError(regexpPlugin.configs["flat/recommended"].rules),
            "perfectionist/sort-exports": "error",
            "perfectionist/sort-named-exports": [
                "error",
                { groups: ["value-export", "type-export"] },
            ],
            "perfectionist/sort-named-imports": [
                "error",
                { groups: ["value-import", "type-import"] },
            ],
        },
    },
    {
        files: typeScriptFiles,
        plugins: { tsdoc },
        rules: { "tsdoc/syntax": "error" },
    },
    {
        files: reactFiles,
        rules: {
            ...atError(reactHooks.configs.flat["recommended-latest"].rules),
            "react-hooks/capitalized-calls": "error",
            "react-hooks/exhaustive-effect-dependencies": "error",
            "react-hooks/fbt": "error",
            "react-hooks/hooks": "error",
            "react-hooks/invariant": "error",
            "react-hooks/memo-dependencies": "error",
            "react-hooks/memoized-effect-dependencies": "error",
            "react-hooks/no-deriving-state-in-effects": "error",
            "react-hooks/rule-suppression": "error",
            "react-hooks/syntax": "error",
            // Revisit when the project uses React Compiler.
            "react-hooks/todo": "off",
        },
    },
    {
        files: ["apps/investlab/**"],
        rules: { "no-console": ["error", { allow: ["warn", "error", "debug"] }] },
    },
    {
        files: newRuntimeFiles,
        rules: {
            "unicorn/prefer-temporal": "error",
            "unicorn/prefer-error-is-error": "error",
            "unicorn/prefer-regexp-escape": "error",
            "unicorn/prefer-uint8array-hex": "error",
            "unicorn/prefer-uint8array-base64": "error",
        },
    },
    prettier,
    {
        files: ["**/*.cjs"],
        rules: { "@typescript-eslint/no-require-imports": "off" },
    },
    {
        files: testFiles,
        rules: {
            "@typescript-eslint/non-nullable-type-assertion-style": "error",
            "@typescript-eslint/no-magic-numbers": "off",
            "@typescript-eslint/no-non-null-assertion": "off",
            "@typescript-eslint/unbound-method": "off",
            "max-lines": "off",
            "max-nested-callbacks": "off",
            "unicorn/max-nested-calls": "off",
            "unicorn/no-global-object-property-assignment": "off",
            // Revisit when it lets an async function return a promise.
            "unicorn/no-useless-promise-resolve-reject": "off",
            "unicorn/no-top-level-assignment-in-function": "off",
            "unicorn/no-unnecessary-default-arguments": "off",
            "unicorn/no-unused-properties": "off",
            "unicorn/prefer-dom-node-html-methods": "off",
            "unicorn/require-css-escape": "off",
        },
    },
    {
        files: ["**/scripts/**"],
        rules: {
            "no-console": "off",
            "unicorn/no-process-exit": "off",
            "unicorn/prefer-module": "off",
        },
    },
    {
        files: javaScriptFiles,
        extends: [tseslint.configs.disableTypeChecked],
        rules: {
            "@typescript-eslint/explicit-function-return-type": "off",
            "constructor-super": "error",
            "dot-notation": "error",
            "getter-return": "error",
            "no-class-assign": "error",
            "no-const-assign": "error",
            "no-dupe-args": "error",
            "no-dupe-class-members": "error",
            "no-dupe-keys": "error",
            "no-func-assign": "error",
            "no-import-assign": "error",
            "no-new-native-nonconstructor": "error",
            "no-obj-calls": "error",
            "no-redeclare": "error",
            "no-setter-return": "error",
            "no-this-before-super": "error",
            "no-undef": "error",
            "no-unreachable": "error",
            "no-unsafe-negation": "error",
            "no-with": "error",
        },
    },
    {
        rules: {
            // Revisit when Node has `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
        },
    },
    {
        files: ["packages/**"],
        rules: {
            // Revisit when Node has `Promise.try()`.
            "unicorn/prefer-promise-try": "off",
            // Revisit when Node has `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
            // Revisit when Node has `Map#getOrInsertComputed()`.
            "unicorn/prefer-get-or-insert-computed": "off",
            // Revisit when Node has `Temporal`.
            "unicorn/prefer-temporal": "off",
            // Revisit when Node has `Error.isError()`.
            "unicorn/prefer-error-is-error": "off",
            // Revisit when Node has `RegExp.escape()`.
            "unicorn/prefer-regexp-escape": "off",
            // Revisit when Node has `Uint8Array#toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
            // Revisit when Node has `Uint8Array#toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",
        },
    },
    {
        files: ["apps/investlab/**", "apps/green-beard/**", "apps/qup-web/**", "packages/**"],
        rules: {
            // Revisit when the browsers we target have `Array#toSorted()`.
            "unicorn/no-array-sort": "off",
            // Revisit when the browsers we target have `Array#toReversed()`.
            "unicorn/no-array-reverse": "off",
            // Revisit when the browsers we target have `Array#toSpliced()`.
            "unicorn/no-array-splice": "off",
            // Revisit when the browsers we target have `Object.groupBy()`.
            "unicorn/prefer-group-by": "off",
            // Revisit when the browsers we target have `Promise.try()`.
            "unicorn/prefer-promise-try": "off",
            // Revisit when the browsers we target have `Promise.withResolvers()`.
            "unicorn/prefer-promise-with-resolvers": "off",
            // Revisit when the browsers we target have iterator helpers.
            "unicorn/prefer-iterator-helpers": "off",
            // Revisit when the browsers we target have `Iterator#toArray()`.
            "unicorn/prefer-iterator-to-array": "off",
            // Revisit when the browsers we target have iterator helpers.
            "unicorn/prefer-iterator-to-array-at-end": "off",
            // Revisit when the browsers we target have `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
            // Revisit when the browsers we target have `Array.fromAsync()`.
            "unicorn/prefer-array-from-async": "off",
            // Revisit when the browsers we target have the Set methods.
            "unicorn/prefer-set-methods": "off",
            // Revisit when the browsers we target have `Map#getOrInsertComputed()`.
            "unicorn/prefer-get-or-insert-computed": "off",
            // Revisit when the browsers we target have `Symbol.dispose`.
            "unicorn/prefer-dispose": "off",
            // Revisit when the browsers we target have `AbortSignal.any()`.
            "unicorn/prefer-abort-signal-any": "off",
            // Revisit when the browsers we target have `URL.canParse()`.
            "unicorn/prefer-url-can-parse": "off",
            // Revisit when the browsers we target have `Response.json()`.
            "unicorn/prefer-response-static-json": "off",
            // Revisit when the browsers we target have `Element#setHTML()`.
            "unicorn/prefer-dom-node-html-methods": "off",
            // Revisit when the browsers we target have `Temporal`.
            "unicorn/prefer-temporal": "off",
            // Revisit when the browsers we target have `Error.isError()`.
            "unicorn/prefer-error-is-error": "off",
            // Revisit when the browsers we target have `RegExp.escape()`.
            "unicorn/prefer-regexp-escape": "off",
            // Revisit when the browsers we target have `Uint8Array#toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
            // Revisit when the browsers we target have `Uint8Array#toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",
        },
    },
    {
        files: ["claude-plugins/**"],
        rules: {
            // Revisit when Node has `Promise.try()`.
            "unicorn/prefer-promise-try": "off",
            // Revisit when Node has `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
            // Revisit when Node has `Map#getOrInsertComputed()`.
            "unicorn/prefer-get-or-insert-computed": "off",
            // Revisit when Node has `Temporal`.
            "unicorn/prefer-temporal": "off",
            // Revisit when Node has `Error.isError()`.
            "unicorn/prefer-error-is-error": "off",
            // Revisit when Node has `RegExp.escape()`.
            "unicorn/prefer-regexp-escape": "off",
            // Revisit when Node has `Uint8Array#toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
            // Revisit when Node has `Uint8Array#toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",
        },
    },
    // Test structure (ADR 0008): every file a Vitest config includes, never a harness, given, builder or setup file.
    // The other four rules carry the fleet's values.
    {
        files: [
            "**/*.{test,spec}.{ts,tsx,mts,cts,svelte.ts,js,jsx,mjs,cjs}",
            "**/*.{test,spec}-d.{ts,tsx,mts,cts}",
            "**/*.integration.{ts,tsx}",
            "**/*.integration-platform.{ts,tsx}",
        ],
        plugins: { vitest },
        rules: {
            "vitest/require-top-level-describe": ["error", { maxNumberOfTopLevelDescribes: 1 }],
            "vitest/max-nested-describe": ["error", { max: 2 }],
            "vitest/valid-expect": "error",
            "vitest/valid-title": "error",
            "vitest/no-focused-tests": ["error", { fixable: true }],
            "vitest/no-disabled-tests": "error",
        },
    },
    ...cleanArchitectureLint(investlabLayout),
);
