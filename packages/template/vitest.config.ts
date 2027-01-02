import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "template",
    // What is wrong with a text is said in English here.
    setupFiles: ["@satd/language/english"],
    include: ["test/**/*.test.ts"],
  },
});
