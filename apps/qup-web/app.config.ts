import { codecovVitePlugin } from "@codecov/vite-plugin";
import { defineConfig } from "@solidjs/start/config";
import { msw } from "msw/vite";

const codecovToken = process.env["CODECOV_TOKEN"]?.trim();

export default defineConfig({
    middleware: "./src/middleware.ts",
    server: {
        preset: "node-server",
    },
    solid: {
        babel: {
            plugins: [["@babel/plugin-syntax-decorators", { version: "legacy" }]],
        },
    },
    // Codecov bundle analysis runs only on the client router: the server bundle is not user-shipped.
    // `router` typed inline: SolidStart's vite option type collapses to `any`
    // (it imports types vinxi 0.5 no longer ships).
    // Under portless the page is HTTPS but vinxi's HMR socket is plain ws on a random port: connect to it directly. Safari blocks that ws:// socket (no HMR there; see README).
    vite: ({ router }: { router: "server" | "client" | "server-function" }) => ({
        ...(process.env["PORTLESS_URL"] != null && {
            server: { hmr: { protocol: "ws", host: "localhost" } },
        }),
        plugins:
            router === "client"
                ? [
                      codecovVitePlugin({
                          enableBundleAnalysis: Boolean(codecovToken),
                          bundleName: "qup-web",
                          ...(codecovToken != null && { uploadToken: codecovToken }),
                          gitService: "github",
                      }),
                      // worker-only mode also emits the worker into builds, so it only runs on the dev server.
                      { ...msw({ mode: "worker-only" }), apply: "serve" },
                  ]
                : [],
    }),
});
