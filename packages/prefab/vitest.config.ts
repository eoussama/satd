import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "prefab",
    // Some tests go through hundreds of documents made by chance. They take a second or two, and several more on a busy machine.
    testTimeout: 20_000,
    include: ["test/**/*.test.ts"],
  },
});
