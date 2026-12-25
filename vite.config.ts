// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig as defineLovableConfig } from "@lovable.dev/vite-tanstack-config";
import { defineConfig, type Plugin, type PluginOption, type UserConfig } from "vite";

function isPlugin(plugin: PluginOption): plugin is Plugin {
  return typeof plugin === "object" && plugin !== null && "name" in plugin;
}

const lovableConfig = defineLovableConfig({
  nitro: { preset: "netlify" },
  vite: {
    resolve: { tsconfigPaths: true },
    css: { transformer: "postcss" },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});

export default defineConfig(async (environment) => {
  const config: UserConfig = await lovableConfig(environment);

  return {
    ...config,
    plugins: (config.plugins ?? []).filter(
      (plugin) => !isPlugin(plugin) || plugin.name !== "vite-tsconfig-paths",
    ),
  } satisfies UserConfig;
});
