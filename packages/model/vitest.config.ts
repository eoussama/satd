import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "model",
    // Some tests change documents by chance hundreds of times. They take a second or two, and several more on a busy machine.
    testTimeout: 20_000,
    include: ["test/**/*.test.ts"],
  },
});
