import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "keymap",
    include: ["test/**/*.test.ts"],
  },
});
