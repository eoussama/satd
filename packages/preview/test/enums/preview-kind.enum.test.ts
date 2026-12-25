import { describe, expect, it } from "vitest";

import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";



describe("the kinds of preview", () => {
  it("should tell a skin, a vehicle and an object from a number that is never drawn", () => {
    expect(EPreviewKind).toEqual({ NONE: "none", SKIN: "skin", VEHICLE: "vehicle", OBJECT: "object" });
  });
});
