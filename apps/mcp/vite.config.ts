import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { publishable } from "./config/package.ts";



/*
 * The server is one file that needs nothing else: whoever runs it with npx downloads it and no packages behind it.
 * The folder it is built into is the package, and is what is published.
 */
export default defineConfig({
  plugins: [publishable()],
  build: {
    ssr: "src/index.ts",
    target: "node22",
    outDir: "dist",
    minify: true,
    rolldownOptions: {
      output: { entryFileNames: "index.js", codeSplitting: false },
    },
  },
  resolve: {
    // The protocol's package can hand what it does to a program that measures it. Nothing here does, so none of that is in the file.
    alias: { "@opentelemetry/api": fileURLToPath(new URL("src/core/untold.helper.ts", import.meta.url)) },
  },
  ssr: { noExternal: true },
});
