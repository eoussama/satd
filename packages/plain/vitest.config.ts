import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "plain",
    include: ["test/**/*.test.ts"],
  },
});
