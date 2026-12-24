import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "pawn",
    include: ["test/**/*.test.ts"],
  },
});
