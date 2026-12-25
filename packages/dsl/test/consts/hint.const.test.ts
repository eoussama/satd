import { describe, expect, it } from "vitest";

import { AT_WORD_HINTS, FUNCTION_HINTS, PROPERTY_ALIASES, PROPERTY_HINTS } from "../../src/consts/hint.const.ts";
import { ESheetProperty } from "../../src/enums/property.enum.ts";



/**
 * @description
 * The names of the properties a sheet has
 */
const PROPERTIES: ReadonlyArray<string> = Object.values(ESheetProperty);

describe("the property aliases", () => {
  it("should each stand for a property, under a name that is none", () => {
    for (const [alias, property] of Object.entries(PROPERTY_ALIASES)) {
      expect(PROPERTIES, alias).toContain(property);
      expect(PROPERTIES, alias).not.toContain(alias);
    }
  });

  it("should know what CSS and the natives call a property", () => {
    expect(PROPERTY_ALIASES["text-align"]).toBe("alignment");
    expect(PROPERTY_ALIASES.content).toBe("text");
    expect(PROPERTY_ALIASES.string).toBe("text");
    expect(PROPERTY_ALIASES["preview-rot"]).toBe("preview-rotation");
    expect(PROPERTY_ALIASES["preview-veh-col"]).toBe("preview-vehicle-colors");
  });
});

describe("the property hints", () => {
  it("should be for names that are no property and no alias", () => {
    for (const name of Object.keys(PROPERTY_HINTS)) {
      expect(PROPERTIES, name).not.toContain(name);
      expect(Object.keys(PROPERTY_ALIASES), name).not.toContain(name);
    }
  });

  it("should cover what a writer of CSS reaches for", () => {
    expect(Object.keys(PROPERTY_HINTS)).toEqual(["width", "height", "left", "top", "x", "y", "font-size", "font-family", "background", "box", "text-shadow", "opacity", "z-index", "padding", "margin", "border"]);
  });

  it("should each be whole sentences that name what to write", () => {
    for (const hint of Object.values(PROPERTY_HINTS)) {
      expect(hint).toMatch(/^[A-Z].*\.$/);
    }

    expect(PROPERTY_HINTS.width).toContain("text-size");
    expect(PROPERTY_HINTS.left).toContain("position");
    expect(PROPERTY_HINTS["font-size"]).toContain("letter-size");
    expect(PROPERTY_HINTS.background).toContain("box-color");
  });
});

describe("the function hints", () => {
  it("should cover the functions of CSS a color or a number is written with", () => {
    expect(Object.keys(FUNCTION_HINTS)).toEqual(["rgb", "rgba", "hsl", "hsla", "calc", "var"]);
    expect(FUNCTION_HINTS.calc).toContain("(150 + 18)");
    expect(FUNCTION_HINTS.var).toContain("$name");
  });
});

describe("the at-word hints", () => {
  it("should cover the at-rules of CSS and of its preprocessors, without their at sign", () => {
    expect(Object.keys(AT_WORD_HINTS)).toEqual(["media", "import", "mixin", "include", "apply", "extend", "document", "title", "font-face"]);
    expect(AT_WORD_HINTS.document).toContain("@name");
  });
});
