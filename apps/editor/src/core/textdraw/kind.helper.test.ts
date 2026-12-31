import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { getTextDrawKind, hasNothingToRead, hasUnseenText, isBlankText } from "./kind.helper.ts";



describe("a blank text", () => {
  it("should be one underscore or more", () => {
    expect(isBlankText("_")).toBe(true);
    expect(isBlankText("___")).toBe(true);
  });

  it("should be underscores on several lines", () => {
    expect(isBlankText("_~n~_")).toBe(true);
    expect(isBlankText("~n~_")).toBe(true);
  });

  it("should not be new lines alone", () => {
    expect(isBlankText("~n~")).toBe(false);
  });

  it("should be a text with nothing but spaces in it, or nothing at all, which is written as an underscore", () => {
    expect(isBlankText(" ")).toBe(true);
    expect(isBlankText("")).toBe(true);
    expect(isBlankText("_ ")).toBe(true);
  });

  it("should not be a text with anything else in it", () => {
    expect(isBlankText("_a")).toBe(false);
    expect(isBlankText("a ")).toBe(false);
    expect(isBlankText("~r~_")).toBe(false);
  });
});

describe("a text with nothing to read", () => {
  it("should be a blank one, or one whose letters have no width", () => {
    expect(hasNothingToRead(createTextDraw({ id: "a", name: "A", text: "_" }))).toBe(true);
    expect(hasNothingToRead(createTextDraw({ id: "a", name: "A", text: "box", letterSize: { x: 0, y: 5 } }))).toBe(true);
  });

  it("should not be one with letters, however low they are", () => {
    expect(hasNothingToRead(createTextDraw({ id: "a", name: "A", text: "box", letterSize: { x: 0.5, y: 0 } }))).toBe(false);
  });
});

describe("a text of which nothing shows", () => {
  it("should be one that says something with letters that have no width", () => {
    expect(hasUnseenText(createTextDraw({ id: "a", name: "A", text: "_Login", useBox: true, letterSize: { x: 0, y: 5 } }))).toBe(true);
    expect(hasUnseenText(createTextDraw({ id: "a", name: "A", text: "Login", letterSize: { x: 0, y: 1 } }))).toBe(true);
  });

  it("should not be a box that says nothing, a text with letters, or what has no letters", () => {
    expect(hasUnseenText(createTextDraw({ id: "a", name: "A", text: "_", useBox: true, letterSize: { x: 0, y: 5 } }))).toBe(false);
    expect(hasUnseenText(createTextDraw({ id: "a", name: "A", text: "Login", letterSize: { x: 0.3, y: 1 } }))).toBe(false);
    expect(hasUnseenText(createTextDraw({ id: "a", name: "A", text: "hud:radardisc", font: EFont.SPRITE, letterSize: { x: 0, y: 0 } }))).toBe(false);
  });
});

describe("the kind of a TextDraw", () => {
  it("should be text for each font that draws letters", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(getTextDrawKind(createTextDraw({ id: "a", name: "A", text: "Hello", font }))).toBe(ETextDrawKind.TEXT);
    }
  });

  it("should be a sprite for font 4 and a model preview for font 5, whatever else they hold", () => {
    expect(getTextDrawKind(createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, useBox: true }))).toBe(ETextDrawKind.SPRITE);
    expect(getTextDrawKind(createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, useBox: true }))).toBe(ETextDrawKind.PREVIEW);
  });

  it("should be a box for text with its box on and nothing to read", () => {
    expect(getTextDrawKind(createTextDraw({ id: "a", name: "A", text: "_", useBox: true }))).toBe(ETextDrawKind.BOX);
    expect(getTextDrawKind(createTextDraw({ id: "a", name: "A", text: "box", letterSize: { x: 0, y: 5 }, useBox: true }))).toBe(ETextDrawKind.BOX);
  });

  it("should be text for blank text with its box off, and for text with its box on that has letters", () => {
    expect(getTextDrawKind(createTextDraw({ id: "a", name: "A", text: "_", useBox: false }))).toBe(ETextDrawKind.TEXT);
    expect(getTextDrawKind(createTextDraw({ id: "a", name: "A", text: "Score", useBox: true }))).toBe(ETextDrawKind.TEXT);
  });
});
