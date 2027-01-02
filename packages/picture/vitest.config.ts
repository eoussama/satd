import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "picture",
    include: ["test/**/*.test.ts"],
  },
});
