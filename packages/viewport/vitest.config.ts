import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "viewport",
    // The ones that try thousands of things by chance, or large files, take a second, and several more on a busy machine.
    testTimeout: 20_000,
    include: ["test/**/*.test.ts"],
  },
});
