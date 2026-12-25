import { describe, expect, it } from "vitest";

import { MAX_SPRITE_LIBRARY_LENGTH } from "../../src/consts/limit.const.ts";
import { ESpriteLibrary } from "../../src/enums/sprite-library.enum.ts";



describe("the client's own sprite libraries", () => {
  it("should be the three the client compares a library with", () => {
    expect(Object.values(ESpriteLibrary)).toEqual(["hud", "samaps", "vehicleprev"]);
  });

  it("should be named in small letters, as the client compares them", () => {
    for (const library of Object.values(ESpriteLibrary)) {
      expect(library).toBe(library.toLowerCase());
    }
  });

  it("should have one name longer than what the client tells any other library by", () => {
    const long = Object.values(ESpriteLibrary).filter(library => library.length > MAX_SPRITE_LIBRARY_LENGTH);

    expect(long).toEqual([ESpriteLibrary.VEHICLE_PREVIEW]);
  });
});
