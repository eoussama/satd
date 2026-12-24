import { defineConfig } from "vitest/config";



export default defineConfig({
  test: {
    // Each package tests itself, with its own config; from here they all run in one go.
    projects: ["packages/*", "apps/*"],
  },
});
