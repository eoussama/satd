import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "prefab",
    include: ["test/**/*.test.ts"],
  },
});
