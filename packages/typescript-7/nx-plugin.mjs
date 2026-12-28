import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const TSC = "node packages/typescript-7/node_modules/typescript/bin/tsc";

// svelte-check type-checks this one: tsc cannot read .svelte files.
const SVELTE_CONFIG = "apps/green-beard/tsconfig.json";

/**
 * The configs of a project that its `typecheck` target covers.
 *
 * @param {string} workspaceRoot
 * @param {string} projectRoot
 */
const coveredConfigs = (workspaceRoot, projectRoot) => {
    const main = readFileSync(path.join(workspaceRoot, projectRoot, "tsconfig.json"), "utf8");
    const hasTooling = existsSync(path.join(workspaceRoot, projectRoot, "tsconfig.node.json"));
    return [
        ...(main.includes('"files": []') ? [] : ["tsconfig.json"]),
        ...(hasTooling ? ["tsconfig.node.json"] : []),
        ...(main.includes('"./tsconfig.test.json"') ? ["tsconfig.test.json"] : []),
    ]
        .map((name) => path.posix.join(projectRoot, name))
        .filter((config) => config !== SVELTE_CONFIG);
};

/**
 * Checks each config on its own: `tsc --build --noEmit` rejects project references (TS6310)
 * and overwrites the build info of the `typecheck` target.
 *
 * @param {string} config
 */
const checkCommand = (config) => {
    const { dir, name } = path.posix.parse(config);
    const buildInfo = path.posix.join(dir, "out-tsc/ts7", `${name}.tsbuildinfo`);
    return `${TSC} -p ${config} --noEmit --incremental --tsBuildInfoFile ${buildInfo}`;
};

/** @type {import("nx/src/project-graph/plugins").CreateNodes} */
export const createNodes = [
    "{tsconfig.json,{apps,packages}/*/tsconfig.json}",
    (files, _options, { workspaceRoot }) =>
        files.map((file) => {
            const root = path.posix.dirname(file);
            const target = {
                executor: "nx:run-commands",
                options: {
                    commands: coveredConfigs(workspaceRoot, root).map((config) =>
                        checkCommand(config),
                    ),
                    parallel: false,
                },
                cache: true,
                dependsOn: ["^build"],
                inputs: [
                    ...(root === "."
                        ? [
                              "{projectRoot}/*.ts",
                              "{projectRoot}/tsconfig.node.json",
                              "sharedGlobals",
                          ]
                        : ["default", "^production"]),
                    "{workspaceRoot}/packages/ts-configs/tsconfig.*.json",
                    "{workspaceRoot}/packages/typescript-7/*",
                    { dependentTasksOutputFiles: "**/*.{d.ts,d.cts,d.mts}", transitive: true },
                ],
                outputs: [],
            };
            return [file, { projects: { [root]: { targets: { "typecheck:ts7": target } } } }];
        }),
];
