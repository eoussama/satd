import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { listPage } from "./config/groups.ts";
import { notices } from "./config/notices.ts";
import { preload } from "./config/preload.ts";
import { serviceWorker } from "./config/service-worker.ts";
import { HELP_NAME, TEXTS_NAME } from "./src/core/consts/worker.const.ts";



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
      // The page loads the editor itself once it speaks a language, and the editor counts as something the page starts with all the same.
      input: {
        index: fileURLToPath(new URL("./index.html", import.meta.url)),
        editor: fileURLToPath(new URL("./src/editor.tsx", import.meta.url)),
      },
      output: {
        codeSplitting: {
          groups: [
            // What loads a language, and then the editor, is not kept with the editor: that would be there first.
            { name: (id, context) => listPage(context).has(id) ? "page" : null, priority: 3 },

            // React and the primitives of the interface change with their versions alone, so somebody who was here before keeps this file
            // as the editor changes, and fetches less.
            { name: "libraries", tags: ["$initial"], test: /[\\/]node_modules[\\/]/, priority: 2 },

            // All the rest the editor starts with stays in one file: left to itself, it would be scattered over many small ones.
            { name: "editor", tags: ["$initial"], priority: 1 },

            // What the editor says in each language is a file the service worker knows by its name.
            { name: id => `${TEXTS_NAME}${/([\w-]+)\.json$/.exec(id)?.[1]}`, test: /[\\/]language[\\/]src[\\/]texts[\\/]/, priority: 4 },
            { name: id => `${HELP_NAME}${/([\w-]+)\.json$/.exec(id)?.[1]}`, test: /[\\/]language[\\/]src[\\/]help[\\/]/, priority: 4 },
          ],
        },
      },
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(manifest.version),
  },
});
