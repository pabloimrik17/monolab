import eslint from "@eslint/js";
import pluginVitest from "@vitest/eslint-plugin";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import pluginPerfectionist from "eslint-plugin-perfectionist";
import pluginReactHooks from "eslint-plugin-react-hooks";
import pluginRegexp from "eslint-plugin-regexp";
import pluginTsdoc from "eslint-plugin-tsdoc";
import pluginUnicorn from "eslint-plugin-unicorn";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint, { globs } from "typescript-eslint";
import { cleanArchitecture } from "./eslint.clean-architecture.ts";

const TEST_FILES = [
    "**/*.{test,spec,integration,integration-platform,browser,harness,mock,stories,test-d,spike}.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "**/{__tests__,__spikes__,mock,mocks,test,tests,e2e,testing,fixtures}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "**/vitest-*setup*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "**/*-fixtures.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
];

export default defineConfig(
    // Files no rule reads.
    globalIgnores([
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
        "**/app.config.timestamp_*.js",
        "**/.nx/**",
        "**/.svelte-kit/**",
        "**/.vercel/**",
        "**/.expect/**",
    ]),

    // Presets every code file starts from.
    {
        files: [globs.jsts],
        extends: [
            eslint.configs.recommended,
            tseslint.configs.strictTypeChecked,
            tseslint.configs.stylisticTypeChecked,
            pluginRegexp.configs["flat/recommended"],
            pluginUnicorn.configs.recommended,
        ],
    },

    // Language options.
    {
        files: [globs.jsts],
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    {
        files: ["**/*.cjs", "**/*.mjs", "**/*.config.{js,ts,cjs,mjs}"],
        languageOptions: {
            ecmaVersion: 2025,
            globals: { ...globals.node },
        },
    },
    {
        files: ["*.config.ts", "eslint.clean-architecture.ts"],
        languageOptions: {
            parserOptions: {
                projectService: false,
                project: "tsconfig.node.json",
            },
        },
    },
    {
        files: ["apps/investlab/*.config.ts"],
        languageOptions: {
            parserOptions: {
                projectService: false,
                project: "apps/investlab/tsconfig.node.json",
            },
        },
    },
    {
        files: ["apps/green-beard/vitest.config.ts"],
        languageOptions: {
            parserOptions: {
                projectService: false,
                project: "apps/green-beard/tsconfig.node.json",
            },
        },
    },
    {
        files: [
            "packages/{drizzle-neverthrow,http-client,qup-domain,react-clean,react-hooks,solid-clean,ts-types}/src/**/*.{test,test-d,spec,integration}.{ts,tsx}",
        ],
        languageOptions: {
            parserOptions: {
                projectService: false,
                project: "tsconfig.eslint.json",
            },
        },
    },

    // Rules of every code file.
    {
        files: [globs.jsts],
        rules: {
            // ESLint rules
            "array-callback-return": "error",
            "arrow-body-style": "warn",
            "default-case": "warn",
            "default-case-last": "warn",
            eqeqeq: "error",
            "func-names": ["error", "as-needed"],
            "id-denylist": ["warn", "e", "cb", "callback", "fn", "aux", "temp"],
            "id-length": [
                "warn",
                {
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
            "max-depth": "warn",
            "max-lines": ["warn", { max: 650 }],
            "max-lines-per-function": ["warn", { max: 700 }],
            "max-nested-callbacks": ["warn", { max: 4 }],
            "max-params": ["warn", { max: 10 }],
            "no-alert": "warn",
            "no-array-constructor": "error",
            // Revisit when a slow loop shows up.
            "no-await-in-loop": "off",
            "no-bitwise": "error",
            "no-caller": "error",
            "no-constructor-return": "error",
            "no-else-return": "warn",
            "no-eq-null": "error",
            "no-eval": "error",
            "no-extra-bind": "warn",
            "no-implicit-coercion": ["warn", { boolean: false }],
            "no-iterator": "error",
            "no-lonely-if": "warn",
            "no-loop-func": "error",
            "no-multi-assign": "warn",
            "no-multi-str": "error",
            "no-negated-condition": "warn",
            "no-nested-ternary": "error",
            "no-new-wrappers": "error",
            "no-plusplus": ["error", { allowForLoopAfterthoughts: true }],
            "no-return-assign": "error",
            "no-script-url": "error",
            "no-self-compare": "error",
            // Revisit when it understands callbacks.
            "no-unmodified-loop-condition": "off",
            "no-unneeded-ternary": "warn",
            "no-unreachable-loop": "error",
            // The typescript-eslint version replaces it.
            "no-unused-private-class-members": "off",
            "no-useless-call": "error",
            "no-useless-concat": "warn",
            "no-useless-return": "warn",
            "no-var": "error",
            "prefer-arrow-callback": "warn",
            "prefer-const": "error",
            "prefer-exponentiation-operator": "warn",
            "prefer-object-has-own": "warn",
            "prefer-object-spread": "warn",
            "prefer-promise-reject-errors": "warn",
            "prefer-rest-params": "error",
            "prefer-spread": "error",
            "prefer-template": "warn",
            "preserve-caught-error": "warn",

            // Typescript-eslint rules
            "@typescript-eslint/array-type": "warn",
            "@typescript-eslint/ban-ts-comment": [
                "error",
                { "ts-expect-error": "allow-with-description" },
            ],
            "@typescript-eslint/consistent-type-exports": "error",
            "@typescript-eslint/consistent-type-imports": "error",
            "@typescript-eslint/default-param-last": "error",
            "@typescript-eslint/dot-notation": [
                "error",
                { allowIndexSignaturePropertyAccess: true },
            ],
            "@typescript-eslint/explicit-function-return-type": "error",
            "@typescript-eslint/method-signature-style": ["error", "property"],
            "@typescript-eslint/no-deprecated": "warn",
            "@typescript-eslint/no-import-type-side-effects": "error",
            "@typescript-eslint/no-invalid-void-type": ["error", { allowAsThisParameter: true }],
            "@typescript-eslint/no-magic-numbers": [
                "error",
                {
                    enforceConst: true,
                    ignore: [-1, 0, 1],
                    ignoreArrayIndexes: true,
                    ignoreEnums: true,
                    ignoreNumericLiteralTypes: true,
                    ignoreReadonlyClassProperties: true,
                    ignoreDefaultValues: false,
                    ignoreClassFieldInitialValues: false,
                },
            ],
            "@typescript-eslint/no-shadow": "error",
            "@typescript-eslint/no-unnecessary-boolean-literal-compare": "warn",
            "@typescript-eslint/no-unnecessary-condition": "warn",
            "@typescript-eslint/no-unused-expressions": ["error", { allowTernary: true }],
            "@typescript-eslint/no-unused-private-class-members": "error",
            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    enableAutofixRemoval: { imports: true },
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_",
                },
            ],
            "@typescript-eslint/no-use-before-define": "error",
            "@typescript-eslint/no-useless-constructor": "warn",
            "@typescript-eslint/no-useless-empty-export": "error",
            "@typescript-eslint/prefer-includes": "warn",
            "@typescript-eslint/prefer-nullish-coalescing": "warn",
            "@typescript-eslint/prefer-optional-chain": "warn",
            "@typescript-eslint/prefer-reduce-type-parameter": "warn",
            "@typescript-eslint/prefer-string-starts-ends-with": "warn",
            "@typescript-eslint/promise-function-async": "error",
            "@typescript-eslint/require-array-sort-compare": "error",
            "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
            "@typescript-eslint/strict-void-return": "error",
            "@typescript-eslint/switch-exhaustiveness-check": "error",

            // Unicorn plugin
            "unicorn/comment-content": [
                "warn",
                {
                    checkUniformCase: false,
                    ignore: [String.raw`\bapplications?\b`],
                },
            ],
            // Revisit when `arrow-body-style` is dropped.
            "unicorn/consistent-arrow-return-style": "off",
            "unicorn/consistent-boolean-name": ["error", { prefixes: { needs: true } }],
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
            "unicorn/consistent-destructuring": "warn",
            "unicorn/consistent-function-scoping": "warn",
            "unicorn/consistent-function-style": [
                "warn",
                {
                    namedFunctions: "arrow-function",
                    namedExports: "arrow-function",
                    callbacks: "arrow-function",
                },
            ],
            "unicorn/custom-error-definition": "warn",
            // Revisit when we drop `eslint-config-prettier`.
            "unicorn/empty-brace-spaces": "off",
            "unicorn/explicit-length-check": "warn",
            "unicorn/id-match": "warn",
            // Revisit when we want one style for optional loop sources.
            "unicorn/iteration-fallback-style": "off",
            "unicorn/name-replacements": [
                "warn",
                {
                    replacements: {
                        acc: { accumulator: false },
                        arg: { argument: false },
                        args: { arguments: false },
                        ctx: { context: false },
                        doc: {
                            document: false,
                            documentation: false,
                        },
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
            "unicorn/no-array-front-mutation": "warn",
            // Revisit when oxfmt re-indents comments without asterisks.
            "unicorn/no-asterisk-prefix-in-documentation-comments": "off",
            "unicorn/no-async-promise-finally": "error",
            "unicorn/no-await-expression-member": "warn",
            "unicorn/no-barrel-files": "warn",
            "unicorn/no-caught-error-message-rewrite": "warn",
            "unicorn/no-for-each": "off",
            "unicorn/no-invalid-file-input-accept": "error",
            "unicorn/no-keyword-prefix": [
                "warn",
                {
                    disallowedPrefixes: ["new"],
                    checkProperties: false,
                },
            ],
            // Revisit when its fix respects separate sentences.
            "unicorn/no-manually-wrapped-comments": "off",
            "unicorn/no-missing-local-resource": "error",
            // Revisit when oxfmt keeps the parentheses.
            "unicorn/no-nested-ternary": "off",
            // Revisit when our APIs stop using `null`.
            "unicorn/no-null": "off",
            "unicorn/no-repeated-call-wrappers": "warn",
            "unicorn/no-two-element-array-literal-loop": "warn",
            "unicorn/no-unnecessary-default-arguments": "warn",
            "unicorn/no-unreadable-new-expression": "warn",
            "unicorn/no-unsafe-dom-html": "error",
            "unicorn/no-unused-properties": "warn",
            "unicorn/no-useless-undefined": ["error", { checkArrowFunctionBody: false }],
            // Revisit when oxfmt lets us choose.
            "unicorn/number-literal-case": "off",
            "unicorn/prefer-array-some": "warn",
            "unicorn/prefer-at": "warn",
            "unicorn/prefer-dispose": "warn",
            // Revisit when every engine we target has `Error.isError`.
            "unicorn/prefer-error-is-error": "off",
            "unicorn/prefer-export-from": ["error", { checkUsedVariables: false }],
            "unicorn/prefer-import-meta-properties": "warn",
            // Revisit when TypeScript includes it.
            "unicorn/prefer-iterator-concat": "off",
            "unicorn/prefer-json-import": "warn",
            // Revisit when every engine we target has `RegExp.escape`.
            "unicorn/prefer-regexp-escape": "off",
            "unicorn/prefer-short-arrow-method": "warn",
            "unicorn/prefer-spread": "warn",
            // Revisit when every engine we target has `Temporal`.
            "unicorn/prefer-temporal": "off",
            "unicorn/prefer-ternary": "warn",
            // Revisit when every engine we target has `toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",
            // Revisit when every engine we target has `toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
            // Revisit when it reads types.
            "unicorn/require-array-sort-compare": "off",
            "unicorn/require-post-message-target-origin": "error",
            "unicorn/single-line-block-comment-style": ["error", "single-line"],
            "unicorn/string-content": "warn",
            // Revisit when we drop `eslint-config-prettier`.
            "unicorn/template-indent": "off",
            "unicorn/try-complexity": "warn",
        },
    },

    // Console output.
    {
        files: ["apps/investlab/**"],
        rules: {
            // ESLint rules
            "no-console": ["warn", { allow: ["warn", "error", "debug"] }],
        },
    },

    // React hooks.
    {
        files: ["apps/investlab/**", "packages/react-clean/**", "packages/react-hooks/**"],
        extends: [pluginReactHooks.configs.flat["recommended-latest"]],
        rules: {
            // React hooks plugin
            "react-hooks/capitalized-calls": "error",
            "react-hooks/exhaustive-effect-dependencies": "warn",
            "react-hooks/fbt": "error",
            "react-hooks/hooks": "error",
            "react-hooks/invariant": "error",
            "react-hooks/memo-dependencies": "warn",
            "react-hooks/memoized-effect-dependencies": "error",
            "react-hooks/no-deriving-state-in-effects": "error",
            "react-hooks/rule-suppression": "warn",
            "react-hooks/syntax": "error",
            // Revisit when the project uses React Compiler.
            "react-hooks/todo": "off",
        },
    },

    // Sorted imports and exports.
    {
        files: [globs.jsts],
        plugins: { perfectionist: pluginPerfectionist },
        rules: {
            // Perfectionist plugin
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

    // TSDoc comments.
    {
        files: [globs.ts],
        plugins: { tsdoc: pluginTsdoc },
        rules: {
            // TypeScript Doc plugin
            "tsdoc/syntax": "error",
        },
    },

    // Tests, mocks and fixtures.
    {
        files: TEST_FILES,
        rules: {
            // ESLint rules
            "max-lines": "off",
            "max-nested-callbacks": "off",

            // Typescript-eslint rules
            "@typescript-eslint/no-magic-numbers": "off",
            "@typescript-eslint/no-non-null-assertion": "off",
            "@typescript-eslint/unbound-method": "off",

            // Unicorn plugin
            "unicorn/max-nested-calls": "off",
            "unicorn/no-global-object-property-assignment": "off",
            "unicorn/no-top-level-assignment-in-function": "off",
            "unicorn/no-unnecessary-default-arguments": "off",
            "unicorn/no-unused-properties": "off",
            // Revisit when it lets an async function return a promise.
            "unicorn/no-useless-promise-resolve-reject": "off",
            "unicorn/prefer-dom-node-html-methods": "off",
            "unicorn/require-css-escape": "off",
        },
    },

    // Scripts print and return an exit code.
    {
        files: ["**/scripts/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        rules: {
            // ESLint rules
            "no-console": "off",

            // Unicorn plugin
            "unicorn/no-process-exit": "off",
            "unicorn/prefer-module": "off",
        },
    },

    // JavaScript files have no type information.
    {
        files: [globs.js],
        extends: [tseslint.configs.disableTypeChecked],
        rules: {
            // ESLint rules
            "dot-notation": "warn",

            // Typescript-eslint rules
            "@typescript-eslint/explicit-function-return-type": "off",
        },
    },
    {
        files: ["**/*.cjs"],
        rules: {
            // Typescript-eslint rules
            "@typescript-eslint/no-require-imports": "off",
        },
    },

    // Exceptions of this repo.
    {
        files: [
            "**/*.{test,spec}.{ts,tsx,mts,cts,svelte.ts,js,jsx,mjs,cjs}",
            "**/*.{test,spec}-d.{ts,tsx,mts,cts}",
            "**/*.integration.{ts,tsx}",
            "**/*.integration-platform.{ts,tsx}",
        ],
        plugins: { vitest: pluginVitest },
        rules: {
            // Vitest plugin
            "vitest/max-nested-describe": ["warn", { max: 2 }],
            "vitest/no-disabled-tests": "warn",
            "vitest/no-focused-tests": ["warn", { fixable: true }],
            "vitest/require-top-level-describe": ["warn", { maxNumberOfTopLevelDescribes: 1 }],
            "vitest/valid-expect": "error",
            "vitest/valid-title": "error",
        },
    },
    ...cleanArchitecture,
    {
        files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        rules: {
            // Unicorn plugin
            // Revisit when agentic-task-94tg is done.
            "unicorn/no-barrel-files": "off",
        },
    },
    {
        files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        rules: {
            // ESLint rules
            "no-constant-binary-expression": ["error", { checkRelationalComparisons: true }],
        },
    },
    {
        files: [
            "claude-plugins/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
            "**/*.mjs",
            "**/scripts/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
        ],
        rules: {
            // Unicorn plugin
            "unicorn/prefer-error-is-error": "warn",
            "unicorn/prefer-regexp-escape": "warn",
            "unicorn/prefer-temporal": "warn",
            "unicorn/prefer-uint8array-base64": "warn",
            "unicorn/prefer-uint8array-hex": "warn",
        },
    },
    {
        files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        rules: {
            // Unicorn plugin
            // Revisit when Node has `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
        },
    },
    {
        files: ["packages/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        rules: {
            // Unicorn plugin
            // Revisit when Node has `Error.isError()`.
            "unicorn/prefer-error-is-error": "off",
            // Revisit when Node has `Map#getOrInsertComputed()`.
            "unicorn/prefer-get-or-insert-computed": "off",
            // Revisit when Node has `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
            // Revisit when Node has `Promise.try()`.
            "unicorn/prefer-promise-try": "off",
            // Revisit when Node has `RegExp.escape()`.
            "unicorn/prefer-regexp-escape": "off",
            // Revisit when Node has `Temporal`.
            "unicorn/prefer-temporal": "off",
            // Revisit when Node has `Uint8Array#toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",
            // Revisit when Node has `Uint8Array#toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
        },
    },
    {
        files: [
            "apps/investlab/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
            "apps/green-beard/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
            "apps/qup-web/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
            "packages/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
        ],
        rules: {
            // Unicorn plugin
            // Revisit when the browsers we target have `Array#toReversed()`.
            "unicorn/no-array-reverse": "off",
            // Revisit when the browsers we target have `Array#toSorted()`.
            "unicorn/no-array-sort": "off",
            // Revisit when the browsers we target have `Array#toSpliced()`.
            "unicorn/no-array-splice": "off",
            // Revisit when the browsers we target have `AbortSignal.any()`.
            "unicorn/prefer-abort-signal-any": "off",
            // Revisit when the browsers we target have `Array.fromAsync()`.
            "unicorn/prefer-array-from-async": "off",
            // Revisit when the browsers we target have `Symbol.dispose`.
            "unicorn/prefer-dispose": "off",
            // Revisit when the browsers we target have `Element#setHTML()`.
            "unicorn/prefer-dom-node-html-methods": "off",
            // Revisit when the browsers we target have `Error.isError()`.
            "unicorn/prefer-error-is-error": "off",
            // Revisit when the browsers we target have `Map#getOrInsertComputed()`.
            "unicorn/prefer-get-or-insert-computed": "off",
            // Revisit when the browsers we target have `Object.groupBy()`.
            "unicorn/prefer-group-by": "off",
            // Revisit when the browsers we target have iterator helpers.
            "unicorn/prefer-iterator-helpers": "off",
            // Revisit when the browsers we target have `Iterator#toArray()`.
            "unicorn/prefer-iterator-to-array": "off",
            // Revisit when the browsers we target have iterator helpers.
            "unicorn/prefer-iterator-to-array-at-end": "off",
            // Revisit when the browsers we target have `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
            // Revisit when the browsers we target have `Promise.try()`.
            "unicorn/prefer-promise-try": "off",
            // Revisit when the browsers we target have `Promise.withResolvers()`.
            "unicorn/prefer-promise-with-resolvers": "off",
            // Revisit when the browsers we target have `RegExp.escape()`.
            "unicorn/prefer-regexp-escape": "off",
            // Revisit when the browsers we target have `Response.json()`.
            "unicorn/prefer-response-static-json": "off",
            // Revisit when the browsers we target have the Set methods.
            "unicorn/prefer-set-methods": "off",
            // Revisit when the browsers we target have `Temporal`.
            "unicorn/prefer-temporal": "off",
            // Revisit when the browsers we target have `Uint8Array#toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",
            // Revisit when the browsers we target have `Uint8Array#toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
            // Revisit when the browsers we target have `URL.canParse()`.
            "unicorn/prefer-url-can-parse": "off",
        },
    },
    {
        files: ["claude-plugins/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        rules: {
            // Unicorn plugin
            // Revisit when Node has `Error.isError()`.
            "unicorn/prefer-error-is-error": "off",
            // Revisit when Node has `Map#getOrInsertComputed()`.
            "unicorn/prefer-get-or-insert-computed": "off",
            // Revisit when Node has `Iterator.zip()`.
            "unicorn/prefer-iterator-zip": "off",
            // Revisit when Node has `Promise.try()`.
            "unicorn/prefer-promise-try": "off",
            // Revisit when Node has `RegExp.escape()`.
            "unicorn/prefer-regexp-escape": "off",
            // Revisit when Node has `Temporal`.
            "unicorn/prefer-temporal": "off",
            // Revisit when Node has `Uint8Array#toBase64()`.
            "unicorn/prefer-uint8array-base64": "off",
            // Revisit when Node has `Uint8Array#toHex()`.
            "unicorn/prefer-uint8array-hex": "off",
        },
    },

    // qup-web composes dynamic classes written inline with `cn` (src/cn.ts). The rest,
    // such as variables, lookups, calls and `classList`, is left to review.
    {
        files: ["apps/qup-web/**/*.tsx"],
        rules: {
            // ESLint rules
            "no-restricted-syntax": [
                "error",
                {
                    selector:
                        "JSXAttribute[name.name=/^class(Name)?$/] > JSXExpressionContainer > :matches(TemplateLiteral[expressions.length>0], ConditionalExpression, LogicalExpression, BinaryExpression)",
                    message: "Compose dynamic classes with cn (src/cn.ts).",
                },
            ],
        },
    },

    // Formatting is oxfmt's.
    {
        files: [globs.jsts],
        extends: [eslintConfigPrettier],
    },
    {
        files: [
            "**/*.{test,spec}.{ts,tsx,mts,cts,svelte.ts,js,jsx,mjs,cjs}",
            "**/*.{test,spec}-d.{ts,tsx,mts,cts}",
            "**/*.integration.{ts,tsx}",
            "**/*.integration-platform.{ts,tsx}",
        ],
        rules: {
            // Revisit if they clash with oxfmt: the formatter wins, drop them.
            "vitest/padding-around-describe-blocks": "warn",
            "vitest/padding-around-test-blocks": "warn",
        },
    },
);
