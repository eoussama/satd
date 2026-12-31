import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "piece",
    include: ["test/**/*.test.ts"],
  },
});
