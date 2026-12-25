import { describe, expect, it } from "vitest";

import { EModelGroup } from "../../src/enums/model-group.enum.ts";



describe("the groups of models", () => {
  it("should name what a model is to someone who looks for one", () => {
    expect(Object.values(EModelGroup)).toEqual(["skin", "vehicle", "weapon", "component", "object", "samp-object"]);
  });
});
