import { describe, expect, it } from "vitest";

import { EHudClient, EHudPart } from "../../src/index.ts";



describe("the parts of the HUD", () => {
  it("should be the ones that can be shown alone, under names that are kept in settings", () => {
    expect(Object.values(EHudPart)).toEqual(["map", "health", "money", "weapon", "clock", "stars", "chat", "kills"]);
  });
});

describe("the clients", () => {
  it("should be the three shapes the map has, under names that are kept in settings", () => {
    expect(Object.values(EHudClient)).toEqual(["current", "dl", "stretched"]);
  });
});
