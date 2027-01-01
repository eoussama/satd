import { describe, expect, it } from "vitest";

import { describeUnknownAtWord, describeUnknownFunction, describeUnknownProperty, listWords } from "../../src/helpers/hint.helper.ts";



describe("listWords", () => {
  it("should write one word alone", () => {
    expect(listWords(["true"])).toBe("true");
  });

  it("should put or between two words", () => {
    expect(listWords(["true", "false"])).toBe("true or false");
  });

  it("should part more words by commas, with or before the last", () => {
    expect(listWords(["left", "center", "right"])).toBe("left, center or right");
  });

  it("should write nothing for no words", () => {
    expect(listWords([])).toBe("");
  });
});

describe("describeUnknownProperty", () => {
  it("should tell the name of a native the property it sets", () => {
    expect(describeUnknownProperty("TextDrawLetterSize")).toBe("There is no property \"TextDrawLetterSize\". It is written \"letter-size\".");
    expect(describeUnknownProperty("PlayerTextDrawSetShadow")).toBe("There is no property \"PlayerTextDrawSetShadow\". It is written \"shadow\".");
  });

  it("should tell a name in camel case and a British spelling the property they stand for", () => {
    expect(describeUnknownProperty("letterSize")).toBe("There is no property \"letterSize\". It is written \"letter-size\".");
    expect(describeUnknownProperty("colour")).toBe("There is no property \"colour\". It is written \"color\".");
    expect(describeUnknownProperty("boxColour")).toBe("There is no property \"boxColour\". It is written \"box-color\".");
  });

  it("should tell a property of CSS that has another name here that name", () => {
    expect(describeUnknownProperty("text-align")).toBe("There is no property \"text-align\". It is written \"alignment\".");
    expect(describeUnknownProperty("content")).toBe("There is no property \"content\". It is written \"text\".");
  });

  it("should tell a property of CSS that has nothing of its name here what a sheet has in its place", () => {
    expect(describeUnknownProperty("width")).toBe("There is no property \"width\". A TextDraw has no width. Its size is its text-size, and what the two numbers of that mean depends on the alignment and the font.");
    expect(describeUnknownProperty("z-index")).toBe("There is no property \"z-index\". What is drawn over what is the order of the rules.");
    expect(describeUnknownProperty("Opacity")).toContain("its last two digits");
    expect(describeUnknownProperty("padding")).toContain("The game has no padding.");
  });

  it("should tell a name that is near a property that property", () => {
    expect(describeUnknownProperty("aligment")).toBe("There is no property \"aligment\". Did you mean \"alignment\"?");
    expect(describeUnknownProperty("postion")).toBe("There is no property \"postion\". Did you mean \"position\"?");
    expect(describeUnknownProperty("shadw")).toBe("There is no property \"shadw\". Did you mean \"shadow\"?");
  });

  it("should say no more than that the property is none, when nothing is near", () => {
    expect(describeUnknownProperty("banana")).toBe("There is no property \"banana\".");
    expect(describeUnknownProperty("constructor")).toBe("There is no property \"constructor\".");
  });
});

describe("describeUnknownAtWord", () => {
  it("should tell an at-rule of CSS what a sheet has in its place", () => {
    expect(describeUnknownAtWord("@media")).toBe("There is no @media. A sheet has no media queries: the canvas is 640 by 448 on every screen.");
    expect(describeUnknownAtWord("@import")).toBe("There is no @import. A sheet does not read other files: one text is one document.");
    expect(describeUnknownAtWord("@include")).toBe("There is no @include. A sheet has no mixins. The rules of a group share what the group declares.");
    expect(describeUnknownAtWord("@document")).toBe("There is no @document. The document is named with @name.");
  });

  it("should tell an at-word that is near one of the two that one", () => {
    expect(describeUnknownAtWord("@gruop")).toBe("There is no @gruop. Did you mean @group?");
    expect(describeUnknownAtWord("@nmae")).toBe("There is no @nmae. Did you mean @name?");
    expect(describeUnknownAtWord("@Group")).toBe("There is no @Group. Did you mean @group?");
  });

  it("should name the ones there are, when nothing is near", () => {
    expect(describeUnknownAtWord("@supports")).toBe("There is no @supports. A sheet has @group, @name, @palette and @settings.");
    expect(describeUnknownAtWord("@constructor")).toBe("There is no @constructor. A sheet has @group, @name, @palette and @settings.");
  });
});

describe("describeUnknownFunction", () => {
  it("should tell a function of CSS what a sheet writes in its place", () => {
    expect(describeUnknownFunction("rgb")).toBe("A sheet has no functions, and rgb( starts one. A color is written #RRGGBB or #RRGGBBAA.");
    expect(describeUnknownFunction("rgba")).toBe("A sheet has no functions, and rgba( starts one. A color is written #RRGGBBAA, with its alpha from 00 to FF.");
    expect(describeUnknownFunction("calc")).toBe("A sheet has no functions, and calc( starts one. Arithmetic is written in parentheses alone, as in (150 + 18).");
    expect(describeUnknownFunction("var")).toBe("A sheet has no functions, and var( starts one. A named value is written $name.");
    expect(describeUnknownFunction("RGB")).toContain("#RRGGBB");
  });

  it("should say no more than that a sheet has none, for any other", () => {
    expect(describeUnknownFunction("min")).toBe("A sheet has no functions, and min( starts one.");
    expect(describeUnknownFunction("toString")).toBe("A sheet has no functions, and toString( starts one.");
  });
});
