import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EPawnArgument } from "../../src/enums/argument.enum.ts";



/**
 * @description
 * Follow a path such as preview.vehicleColors[0] into a value
 *
 * @param value - The value to look into
 * @param path - The path to follow
 * @returns What the path leads to
 */
function follow(value: unknown, path: string): unknown {
  return path.split(/[.[\]]+/).filter(key => key !== "").reduce<unknown>((inner, key) => (inner as Record<string, unknown>)[key], value);
}

describe("the arguments", () => {
  it("should be the 24 values a script passes for a TextDraw", () => {
    expect(Object.values(EPawnArgument)).toHaveLength(24);
    expect(new Set(Object.values(EPawnArgument)).size).toBe(24);
  });

  it("should each be named after a field of the TextDraw", () => {
    const textdraw = createTextDraw({ id: "a", name: "a" });

    for (const argument of Object.values(EPawnArgument)) {
      expect(["number", "string", "boolean"], argument).toContain(typeof follow(textdraw, argument));
    }
  });
});
