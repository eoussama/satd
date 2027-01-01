import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "keymap",
    include: ["test/**/*.test.ts"],
    // What the packages say is said in English here, whatever the editor speaks.
    setupFiles: ["@satd/language/english"],
  },
});
