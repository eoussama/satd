import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "renderer",
    include: ["test/**/*.test.ts"],
  },
});
