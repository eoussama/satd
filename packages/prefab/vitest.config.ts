import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "prefab",
    // Some tests go through hundreds of documents made at random. They take a few seconds, and more on a busy machine.
    testTimeout: 20_000,
    include: ["test/**/*.test.ts"],
  },
});
