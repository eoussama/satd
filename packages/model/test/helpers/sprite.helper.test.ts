import { describe, expect, it } from "vitest";

import { ESpriteLibrary } from "../../src/enums/sprite-library.enum.ts";
import { splitSpriteText } from "../../src/helpers/sprite.helper.ts";



describe("splitSpriteText", () => {
  it("should take the library from before the colon and the texture from after it", () => {
    expect(splitSpriteText("hud:radar_impound")).toEqual({ library: "hud", texture: "radar_impound", dictionary: "hud" });
    expect(splitSpriteText("LD_SPAC:white")).toEqual({ library: "LD_SPAC", texture: "white", dictionary: "LD_SPAC" });
  });

  it("should return null for a text with no colon", () => {
    expect(splitSpriteText("")).toBeNull();
    expect(splitSpriteText("hud")).toBeNull();
    expect(splitSpriteText("hud radar_impound")).toBeNull();
  });

  it("should part the text at its first colon, and leave further colons to the texture", () => {
    expect(splitSpriteText("a:b:c")).toEqual({ library: "a", texture: "b:c", dictionary: "a" });
    expect(splitSpriteText("hud::")).toEqual({ library: "hud", texture: ":", dictionary: "hud" });
  });

  it("should take a text that names no library or no texture as it is", () => {
    expect(splitSpriteText(":white")).toEqual({ library: "", texture: "white", dictionary: "" });
    expect(splitSpriteText("hud:")).toEqual({ library: "hud", texture: "", dictionary: "hud" });
    expect(splitSpriteText(":")).toEqual({ library: "", texture: "", dictionary: "" });
  });

  it("should keep the dictionary of a library of 10 characters under its whole name", () => {
    expect(splitSpriteText("abcdefghij:texture")?.dictionary).toBe("abcdefghij");
  });

  it("should keep the dictionary of a longer library under its first 10 characters", () => {
    expect(splitSpriteText("abcdefghijk:texture")).toEqual({ library: "abcdefghijk", texture: "texture", dictionary: "abcdefghij" });
    expect(splitSpriteText("load0uk_extra:load0uk")?.dictionary).toBe("load0uk_ex");
  });

  it("should keep the dictionary of each of the client's own libraries under its whole name", () => {
    for (const library of Object.values(ESpriteLibrary)) {
      expect(splitSpriteText(`${library}:texture`)).toEqual({ library, texture: "texture", dictionary: library });
    }
  });

  it("should know the client's own libraries in small letters only", () => {
    expect(splitSpriteText("vehicleprev:400")?.dictionary).toBe("vehicleprev");
    expect(splitSpriteText("VehiclePrev:400")?.dictionary).toBe("VehiclePre");
    expect(splitSpriteText("VEHICLEPREV:400")?.dictionary).toBe("VEHICLEPRE");
  });

  it("should know the client's own libraries by their whole names only", () => {
    expect(splitSpriteText("vehicleprevx:400")?.dictionary).toBe("vehiclepre");
    expect(splitSpriteText("vehiclepre:400")?.dictionary).toBe("vehiclepre");
  });

  it("should take the library of a custom model for any other", () => {
    expect(splitSpriteText("mdl-2000:texture")).toEqual({ library: "mdl-2000", texture: "texture", dictionary: "mdl-2000" });
  });

  it("should leave a text the client would not take to whoever checks it", () => {
    expect(splitSpriteText("models/txd:a\\b")).toEqual({ library: "models/txd", texture: "a\\b", dictionary: "models/txd" });
    expect(splitSpriteText(`hud:${"a".repeat(100)}`)?.texture).toHaveLength(100);
  });
});
