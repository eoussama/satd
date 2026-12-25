import { describe, expect, it } from "vitest";

import { BOUNDS_NAME, CUSTOM_FOLDER, CUSTOM_OBJECT_MODELS, CUSTOM_SKIN_MODELS, EMPTY_DICTIONARIES, MAX_KEPT_MODELS, MAX_KEPT_PREVIEWS, NO_MODEL } from "../../src/consts/model.const.ts";



describe("the constants of the models of a game", () => {
  it("should keep as many previews as a screen can show, and fewer models", () => {
    expect(MAX_KEPT_PREVIEWS).toBe(200);
    expect(MAX_KEPT_MODELS).toBe(64);
  });

  it("should name what a definition gives a model with no file or no textures of its own", () => {
    expect(NO_MODEL).toBe("null");
    expect(Array.from(EMPTY_DICTIONARIES)).toEqual(["generic", "skin"]);
  });

  it("should keep the bounds of an archive under a name no file of an archive can have", () => {
    expect(BOUNDS_NAME.length).toBeGreaterThan(19);
  });

  it("should have the numbers a server can give a custom model, and a folder for them", () => {
    expect(CUSTOM_SKIN_MODELS).toEqual([20001, 30000]);
    expect(CUSTOM_OBJECT_MODELS).toEqual([-30000, -1000]);
    expect(CUSTOM_FOLDER).toBe("custom");
  });
});
