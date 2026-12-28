import { codecovVitePlugin } from "@codecov/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { msw } from "msw/vite";
import { defineConfig, type PluginOption } from "vite";

// Under portless, call the API of the same worktree. The varlock plugin copies process.env when it is imported, so set the URL before that.
const portlessUrl = process.env["PORTLESS_URL"];
if (portlessUrl !== undefined) {
    // eslint-disable-next-line unicorn/no-top-level-side-effects -- the varlock plugin reads the URL when it is imported below.
    process.env["INVESTLAB_API_URL"] = portlessUrl.replace(
        "investlab.localhost",
        "api.investlab.localhost",
    );
}
const { varlockVitePlugin } = await import("@varlock/vite-integration");

// codecovVitePlugin still declares vite@^6 in peerDependencies; cast keeps the
// plugin usable until @codecov/vite-plugin advertises vite@7 support. Drop the
// cast once the upstream peer range widens.
const codecovToken = process.env["CODECOV_TOKEN"]?.trim();
const codecovPlugin = codecovVitePlugin({
    enableBundleAnalysis: Boolean(codecovToken),
    bundleName: "investlab",
    ...(codecovToken != null && { uploadToken: codecovToken }),
    gitService: "github",
}) as PluginOption;

export default defineConfig({
    plugins: [
        varlockVitePlugin(),
        reactRouter(),
        codecovPlugin,
        // worker-only mode also emits the worker into builds, so it only runs on the dev server.
        { ...msw({ mode: "worker-only" }), apply: "serve" },
    ],
    resolve: { tsconfigPaths: true },
});
