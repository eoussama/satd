import { EButton } from "@satd/layout";
import { PICTURED_BUTTONS } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { BUTTON_TEXTURES } from "../../src/consts/button.const.ts";



describe("the textures of the buttons", () => {
  it("should name the texture of each of the four buttons the game has a picture of", () => {
    expect(Array.from(BUTTON_TEXTURES)).toEqual([
      [EButton.UP, "up"],
      [EButton.DOWN, "down"],
      [EButton.LEFT, "left"],
      [EButton.RIGHT, "right"],
    ]);
  });

  it("should have a texture for every button a paint takes a picture for, and for no other", () => {
    expect(new Set(BUTTON_TEXTURES.keys())).toEqual(PICTURED_BUTTONS);
  });
});
