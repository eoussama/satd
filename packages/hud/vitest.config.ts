import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "hud",
    include: ["test/**/*.test.ts"],
  },
});
