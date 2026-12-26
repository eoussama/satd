import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EEdge } from "../enums/edge.enum.ts";
import { describeEdge, getEdge, getSharedTextSizeMeaning, getTextSizeMeaning, nameField, nameTextSize } from "./meaning.helper.ts";



const LEFT = createTextDraw({ id: "l", name: "L", alignment: EAlignment.LEFT });
const CENTER = createTextDraw({ id: "c", name: "C", alignment: EAlignment.CENTER });
const RIGHT = createTextDraw({ id: "r", name: "R", alignment: EAlignment.RIGHT });
const SPRITE = createTextDraw({ id: "s", name: "S", font: EFont.SPRITE, alignment: EAlignment.CENTER });
const PREVIEW = createTextDraw({ id: "p", name: "P", font: EFont.PREVIEW, alignment: EAlignment.RIGHT });

describe("what the text size means", () => {
  it("should be the right edge and the height of a click for text aligned to the left", () => {
    const { x, y } = getTextSizeMeaning(LEFT);

    expect(x.label).toBe("Right edge");
    expect(x.hint).toContain("a place on the canvas and not a width");
    expect(y.label).toBe("Click height");
  });

  it("should be the height of a click and the width for centered text, the two swapped", () => {
    const { x, y } = getTextSizeMeaning(CENTER);

    expect(x.label).toBe("Click height");
    expect(y.label).toBe("Width");
    expect(y.hint).toContain("centered on the position");
  });

  it("should be only where a click lands for text aligned to the right", () => {
    const { x, y } = getTextSizeMeaning(RIGHT);

    expect(x.label).toBe("Click edge");
    expect(y.label).toBe("Click height");
  });

  it("should be the same for every font that draws text", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(getTextSizeMeaning({ ...CENTER, font })).toBe(getTextSizeMeaning(CENTER));
    }
  });

  it("should be a width and a height for a sprite and for a model preview, whatever their alignment", () => {
    expect(getTextSizeMeaning(SPRITE).x.label).toBe("Width");
    expect(getTextSizeMeaning(SPRITE).y.label).toBe("Height");
    expect(getTextSizeMeaning(PREVIEW)).toBe(getTextSizeMeaning(SPRITE));
  });

  it("should say something for each value", () => {
    for (const textdraw of [LEFT, CENTER, RIGHT, SPRITE]) {
      const { x, y } = getTextSizeMeaning(textdraw);

      expect(x.hint.length).toBeGreaterThan(10);
      expect(y.hint.length).toBeGreaterThan(10);
    }
  });

  describe("for several TextDraws", () => {
    it("should be what it means for each when it means the same for all", () => {
      expect(getSharedTextSizeMeaning([LEFT, { ...LEFT, id: "m" }])).toBe(getTextSizeMeaning(LEFT));
      expect(getSharedTextSizeMeaning([SPRITE, PREVIEW])).toBe(getTextSizeMeaning(SPRITE));
    });

    it("should go by the plain names of the two values when it means something else for each", () => {
      const { x, y } = getSharedTextSizeMeaning([LEFT, CENTER]);

      expect(x.label).toBe("X");
      expect(y.label).toBe("Y");
      expect(x.hint).toBe("It means something else for each of the selected TextDraws.");
    });

    it("should be called by what they mean and by what a script calls them", () => {
      expect(nameTextSize(getTextSizeMeaning(LEFT).x.label, "X")).toBe("Right edge, text size X");
      expect(nameTextSize(getSharedTextSizeMeaning([LEFT, CENTER]).y.label, "Y")).toBe("Text size Y");
    });
  });
});

describe("the name of a field", () => {
  it("should start with the words of its row, and go on with what it is called otherwise", () => {
    expect(nameField("Letters", "Letter size X")).toBe("Letters, letter size X");
    expect(nameField("Paint", "Vehicle color 1")).toBe("Paint, vehicle color 1");
  });
});

describe("the outline and the shadow", () => {
  it("should be the outline as soon as it is not 0, whatever the shadow", () => {
    expect(getEdge({ ...LEFT, outline: 1, shadow: 2 })).toBe(EEdge.OUTLINE);
    expect(getEdge({ ...LEFT, outline: -1, shadow: 0 })).toBe(EEdge.OUTLINE);
  });

  it("should be the shadow when only the shadow is not 0", () => {
    expect(getEdge({ ...LEFT, outline: 0, shadow: 2 })).toBe(EEdge.SHADOW);
    expect(getEdge({ ...LEFT, outline: 0, shadow: -3 })).toBe(EEdge.SHADOW);
  });

  it("should be neither when both are 0", () => {
    expect(getEdge({ ...LEFT, outline: 0, shadow: 0 })).toBe(EEdge.NONE);
  });

  it("should say which is in effect", () => {
    expect(describeEdge([{ ...LEFT, outline: 1 }])).toContain("The outline is in effect.");
    expect(describeEdge([{ ...LEFT, outline: 0, shadow: 2 }])).toBe("The shadow is in effect.");
    expect(describeEdge([{ ...LEFT, outline: 0, shadow: 0 }])).toBe("Neither is in effect: both are 0.");
  });

  it("should say that it differs when it does among several TextDraws, and the one they share otherwise", () => {
    expect(describeEdge([{ ...LEFT, outline: 1 }, { ...LEFT, outline: 0 }])).toBe("Which is in effect differs among the selected TextDraws.");
    expect(describeEdge([{ ...LEFT, shadow: 1 }, { ...LEFT, shadow: 5 }])).toBe("The shadow is in effect.");
  });
});
