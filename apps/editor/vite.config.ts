import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { notices } from "./config/notices.ts";
import { serviceWorker } from "./config/service-worker.ts";



const manifest = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  plugins: [react(), tailwindcss(), notices(), serviceWorker()],
  resolve: {
    // What the vendored shadcn/ui components import each other and the cn helper through.
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // Relative asset URLs, so the build works from any path, such as a GitHub Pages project site.
  base: "./",
  build: {
    // What is loaded with the editor is React, the primitives of the interface and the canvas. Whatever shows only once it is opened
    // is in files of its own (core/consts/part.const.ts). Past this many kilobytes, before compression, something of that came back in.
    chunkSizeWarningLimit: 1000,
  },
  define: {
    __APP_VERSION__: JSON.stringify(manifest.version),
  },
});
