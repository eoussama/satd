import { describe, expect, it } from "vitest";

import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { getBackdrop } from "./backdrop.helper.ts";



describe("getBackdrop", () => {
  it("should be the small picture of San Andreas behind a small picture of a screen, and the whole one behind a large one", () => {
    const background = { ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: "san-fierro" };

    expect(getBackdrop(background).backgroundImage).toContain("san-fierro");
    expect(getBackdrop(background, true).backgroundImage).toMatch(/san-fierro\.webp\)$/);
    expect(getBackdrop(background, true)).not.toEqual(getBackdrop(background));
  });

  it("should be a color for everything else, and nothing where nothing is known", () => {
    expect(getBackdrop({ ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: "none" })).toHaveProperty("backgroundColor");
    expect(getBackdrop({ ...DEFAULT_BACKGROUND, kind: EBackground.WHITE })).toHaveProperty("backgroundColor");
    expect(getBackdrop(null)).toEqual({});
  });
});
