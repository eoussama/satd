import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "assets",
    // Some tests read files as large as those of the game. They take a second or two, and several more on a busy machine.
    testTimeout: 20_000,
    include: ["test/**/*.test.ts"],
  },
});
