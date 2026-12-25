import { readFileSync } from "node:fs";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";



const manifest = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative asset URLs, so the build works from any path, such as a GitHub Pages project site.
  base: "./",
  define: {
    __APP_VERSION__: JSON.stringify(manifest.version),
  },
});
