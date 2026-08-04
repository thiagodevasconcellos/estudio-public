import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";

const manualReactRefreshPreamble = {
  name: "manual-react-refresh-preamble",
  transformIndexHtml(html: string) {
    return html.replace(
      "<head>",
      `<head>
    <script type="module">
      import RefreshRuntime from "/@react-refresh";
      RefreshRuntime.injectIntoGlobalHook(window);
      window.$RefreshReg$ = () => {};
      window.$RefreshSig$ = () => (type) => type;
      window.__vite_plugin_react_preamble_installed__ = true;
    </script>`,
    );
  },
} satisfies PluginOption;

export default defineConfig(({ command }) => ({
  base: process.env.VITE_PUBLIC_BASE_PATH?.trim() || "/",
  publicDir: "public",
  plugins: [command === "serve" ? manualReactRefreshPreamble : null, react()].filter(
    Boolean,
  ) as PluginOption[],
  build: {
    emptyOutDir: true,
  },
  server: {
    host: "127.0.0.1",
    port: 5182,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4182,
    strictPort: true,
  },
}));
