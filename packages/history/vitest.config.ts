import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "history",
    include: ["test/**/*.test.ts"],
  },
});
