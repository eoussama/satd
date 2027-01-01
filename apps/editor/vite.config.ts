import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { notices } from "./config/notices.ts";
import { preload } from "./config/preload.ts";
import { serviceWorker } from "./config/service-worker.ts";



const manifest = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  plugins: [react(), tailwindcss(), notices(), preload(), serviceWorker()],
  resolve: {
    // What the vendored shadcn/ui components import each other and the cn helper through.
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // Relative asset URLs, so the build works from any path, such as a GitHub Pages project site.
  base: "./",
  build: {
    // What shows only once it is opened is in files of its own (core/consts/part.const.ts). Past this many kilobytes, before compression,
    // something of that came back into what is loaded with the editor.
    chunkSizeWarningLimit: 750,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // React and the primitives of the interface change with their versions alone, so somebody who was here before keeps this file
            // as the editor changes, and fetches less.
            { name: "libraries", tags: ["$initial"], test: /[\\/]node_modules[\\/]/, priority: 2 },

            // All the rest the editor starts with stays in one file: left to itself, it would be scattered over many small ones.
            { name: "editor", tags: ["$initial"], priority: 1 },
          ],
        },
      },
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(manifest.version),
  },
});
