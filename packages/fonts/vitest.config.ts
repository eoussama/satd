import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "fonts",
    include: ["test/**/*.test.ts"],
  },
});
