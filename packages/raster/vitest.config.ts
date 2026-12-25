import { defineProject } from "vitest/config";



export default defineProject({
  test: {
    name: "raster",
    include: ["test/**/*.test.ts"],
  },
});
