import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "snap",
    include: ["test/**/*.test.ts"],
  },
});
