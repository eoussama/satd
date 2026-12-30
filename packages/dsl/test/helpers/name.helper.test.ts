import { describe, expect, it } from "vitest";

import { ESheetProperty } from "../../src/enums/property.enum.ts";
import { findNearestName, findSheetProperty, formatSheetName, getEditDistance, isSheetWord, toPropertyName } from "../../src/helpers/name.helper.ts";



describe("isSheetWord", () => {
  it("should take a letter or an underscore, then letters, digits, underscores and hyphens", () => {
    for (const name of ["title", "gMenuPlay", "_private", "row2", "my-row", "a", "_", "a--b", "x-"]) {
      expect(isSheetWord(name), name).toBe(true);
    }
  });

  it("should refuse an empty name, a digit or a hyphen in front, a blank, and anything outside ASCII", () => {
    for (const name of ["", "2row", "-row", "my row", "niño", "a.b", "$x", "@group", "row#2", "a\n"]) {
      expect(isSheetWord(name), name).toBe(false);
    }
  });
});

describe("formatSheetName", () => {
  it("should write a word as it is", () => {
    expect(formatSheetName("title")).toBe("title");
    expect(formatSheetName("my-row_2")).toBe("my-row_2");
  });

  it("should write any other name as a text", () => {
    expect(formatSheetName("my row")).toBe("\"my row\"");
    expect(formatSheetName("")).toBe("\"\"");
    expect(formatSheetName("2nd")).toBe("\"2nd\"");
    expect(formatSheetName("say \"hi\"")).toBe(String.raw`"say \"hi\""`);
    expect(formatSheetName("niño")).toBe("\"niño\"");
  });
});

describe("getEditDistance", () => {
  it("should be 0 between a name and itself", () => {
    expect(getEditDistance("color", "color")).toBe(0);
    expect(getEditDistance("", "")).toBe(0);
  });

  it("should count a letter put in, left out or changed as one", () => {
    expect(getEditDistance("colr", "color")).toBe(1);
    expect(getEditDistance("colour", "color")).toBe(1);
    expect(getEditDistance("coler", "color")).toBe(1);
  });

  it("should count two letters that changed places as two", () => {
    expect(getEditDistance("centre", "center")).toBe(2);
  });

  it("should be the length of the other name when one is empty", () => {
    expect(getEditDistance("", "font")).toBe(4);
    expect(getEditDistance("font", "")).toBe(4);
  });

  it("should be the same in either direction", () => {
    expect(getEditDistance("aligment", "alignment")).toBe(getEditDistance("alignment", "aligment"));
    expect(getEditDistance("kitten", "sitting")).toBe(3);
  });
});

describe("findNearestName", () => {
  it("should find a name that is one or two letters away", () => {
    expect(findNearestName("aligment", ["position", "alignment", "color"])).toBe("alignment");
    expect(findNearestName("centre", ["left", "center", "right"])).toBe("center");
  });

  it("should find the nearest of several", () => {
    expect(findNearestName("colr", ["cold", "color", "collar"])).toBe("cold");
    expect(findNearestName("fonts", ["front", "font"])).toBe("font");
  });

  it("should find nothing when every name is further than two letters away", () => {
    expect(findNearestName("width", ["position", "alignment", "color"])).toBeNull();
    expect(findNearestName("middle", ["left", "center", "right"])).toBeNull();
  });

  it("should not take a short name for one that shares no letter with it", () => {
    expect(findNearestName("x", ["id"])).toBeNull();
    expect(findNearestName("ab", ["id"])).toBeNull();
    expect(findNearestName("ie", ["id"])).toBe("id");
    expect(findNearestName("", ["id"])).toBeNull();
  });

  it("should find nothing among no names", () => {
    expect(findNearestName("color", [])).toBeNull();
  });

  it("should not measure a name against one that is longer or shorter by more than two letters", () => {
    expect(findNearestName("a".repeat(2000000), ["position", "alignment", "color"])).toBeNull();
    expect(findNearestName("col", Array.from({ length: 200000 }, () => "a".repeat(2000)))).toBeNull();
  });
});

describe("toPropertyName", () => {
  it("should leave a property as it is", () => {
    for (const property of Object.values(ESheetProperty)) {
      expect(toPropertyName(property)).toBe(property);
    }
  });

  it("should part the words of a name in camel case with hyphens", () => {
    expect(toPropertyName("letterSize")).toBe("letter-size");
    expect(toPropertyName("backgroundColor")).toBe("background-color");
    expect(toPropertyName("previewVehicleColors")).toBe("preview-vehicle-colors");
    expect(toPropertyName("LetterSize")).toBe("letter-size");
  });

  it("should take an underscore for a hyphen", () => {
    expect(toPropertyName("letter_size")).toBe("letter-size");
    expect(toPropertyName("use_box")).toBe("use-box");
  });

  it("should drop the prefix of a native and its Set", () => {
    expect(toPropertyName("TextDrawLetterSize")).toBe("letter-size");
    expect(toPropertyName("PlayerTextDrawSetShadow")).toBe("shadow");
    expect(toPropertyName("TextDrawUseBox")).toBe("use-box");
    expect(toPropertyName("SetOutline")).toBe("outline");
    expect(toPropertyName("TextDrawSetPreviewModel")).toBe("preview-model");
  });

  it("should not take the set of settings for the Set of a native", () => {
    expect(toPropertyName("Settings")).toBe("settings");
  });

  it("should take the British spelling for the American one", () => {
    expect(toPropertyName("colour")).toBe("color");
    expect(toPropertyName("TextDrawBoxColour")).toBe("box-color");
    expect(toPropertyName("backgroundColour")).toBe("background-color");
    expect(toPropertyName("TextDrawSetPreviewVehicleColours")).toBe("preview-vehicle-colors");
  });

  it("should know the names the natives and CSS have for a property", () => {
    expect(toPropertyName("TextDrawSetString")).toBe("text");
    expect(toPropertyName("TextDrawSetPos")).toBe("position");
    expect(toPropertyName("PlayerTextDrawSetPreviewRot")).toBe("preview-rotation");
    expect(toPropertyName("TextDrawSetPreviewVehCol")).toBe("preview-vehicle-colors");
    expect(toPropertyName("text-align")).toBe("alignment");
    expect(toPropertyName("content")).toBe("text");
  });

  it("should bring any other name to lower case with hyphens, though it is no property", () => {
    expect(toPropertyName("zIndex")).toBe("z-index");
    expect(toPropertyName("width")).toBe("width");
    expect(toPropertyName("constructor")).toBe("constructor");
  });
});

describe("findSheetProperty", () => {
  it("should find what a sheet knows of a property", () => {
    expect(findSheetProperty("position")).toEqual({ name: "position", kind: "float", count: 2, rule: true, group: false, shared: false });
    expect(findSheetProperty("origin")).toEqual({ name: "origin", kind: "float", count: 2, rule: false, group: true, shared: false });
  });

  it("should find nothing for a name that is no property", () => {
    expect(findSheetProperty("width")).toBeNull();
    expect(findSheetProperty("Position")).toBeNull();
    expect(findSheetProperty("")).toBeNull();
    expect(findSheetProperty("toString")).toBeNull();
  });
});
