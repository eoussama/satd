import { describe, expect, it } from "vitest";

import { findMarks, isSlip, scoreMatch, scoreNearness, toSearch, toSearchable } from "./match.helper.ts";



/**
 * @description
 * Tell how well a title answers to what is typed, with letters left out and slips allowed
 *
 * @param typed - What is typed
 * @param title - The title
 * @param words - The other names it goes by
 * @param place - Where it belongs
 * @returns How well, from 0 for not at all
 */
function score(typed: string, title: string, words?: string, place?: string): number {
  return scoreMatch(toSearchable(title, words, place), toSearch(typed), true);
}

/**
 * @description
 * Write the letters of a title that are marked for what is typed, each run in brackets
 *
 * @param typed - What is typed
 * @param title - The title
 * @returns The title with its marks
 */
function mark(typed: string, title: string): string {
  return findMarks(title, toSearch(typed)).reduceRight((text, [start, end]) => `${text.slice(0, start)}[${text.slice(start, end)}]${text.slice(end)}`, title);
}

describe("the matching of the command menu", () => {
  describe("how well something answers", () => {
    it("should find it by its title, a part of it, its other names and where it belongs", () => {
      expect(score("grid", "Grid size")).toBeGreaterThan(0);
      expect(score("draw", "TextDraw")).toBeGreaterThan(0);
      expect(score("wallpaper", "Background", "wallpaper, picture")).toBeGreaterThan(0);
      expect(score("canvas", "Nudge", "", "Settings, Canvas")).toBeGreaterThan(0);
      expect(score("zebra", "Grid size", "lines", "Settings")).toBe(0);
    });

    it("should take a code of a color for the name of it, and any other for what stands in it", () => {
      expect(score("~y~", "Color the selected words", "red, yellow")).toBe(score("yellow", "Color the selected words", "red, yellow"));
      expect(score("~R~~h~", "Color the selected words", "red, lighter")).toBe(score("red lighter", "Color the selected words", "red, lighter"));
      expect(score("~y~", "Position Y")).toBe(0);
      expect(score("~u~", "Undo")).toBe(score("u", "Undo"));
    });

    it("should find words in any order, and need each of them", () => {
      expect(score("size grid", "Grid size")).toBeGreaterThan(0);
      expect(score("size zebra", "Grid size")).toBe(0);
    });

    it("should put the very title before the start of one, that before a part of one, and all of them before another name", () => {
      const scores = [
        score("text", "Text"),
        score("text", "Text size"),
        score("text", "New text"),
        score("tex", "New text"),
        score("ext", "New text"),
      ];

      expect(scores).toEqual([...scores].sort((first, second) => second - first));
      expect(new Set(scores).size).toBe(scores.length);
      expect(score("image", "Export as an image")).toBeGreaterThan(score("image", "Background", "image"));
    });

    it("should find a word with letters left out", () => {
      expect(score("bckgrnd", "Background")).toBeGreaterThan(0);
      expect(score("fnt", "Font")).toBeGreaterThan(0);
      expect(score("expwn", "Export to Pawn")).toBeGreaterThan(0);
    });

    it("should find a word with one slip of a finger in it, whole or only begun", () => {
      expect(score("allignment", "Alignment")).toBeGreaterThan(0);
      expect(score("aligmnent", "Alignment")).toBeGreaterThan(0);
      expect(score("opuline", "Outline")).toBe(0);
      expect(score("outkine", "Outline")).toBeGreaterThan(0);
      expect(score("porpert", "Properties")).toBeGreaterThan(0);
    });

    it("should take a number for what it is", () => {
      expect(score("99999", "Chair 19999")).toBe(0);
      expect(score("199", "Chair 19999")).toBeGreaterThan(0);
    });

    it("should find neither of those when it is asked not to be lenient", () => {
      expect(scoreMatch(toSearchable("Background"), toSearch("bckgrnd"), false)).toBe(0);
      expect(scoreMatch(toSearchable("Outline"), toSearch("outkine"), false)).toBe(0);
    });

    it("should find words that are typed together and written apart", () => {
      expect(score("samp", "SA-MP")).toBeGreaterThan(0);
      expect(score("openmp", "open.mp")).toBeGreaterThan(0);
      expect(score("gridsize", "Grid size")).toBeGreaterThan(0);
      expect(score("ridsize", "Grid size")).toBe(0);
    });

    it("should take the first letters of the words for the words", () => {
      expect(score("ztf", "Zoom to fit")).toBeGreaterThan(0);
    });

    it("should read British spelling and what is cut short, and still find a name that is written so", () => {
      expect(score("colour", "Box color")).toBeGreaterThan(0);
      expect(score("bg", "Background")).toBeGreaterThan(0);
      expect(score("bg", "speedo_bg")).toBeGreaterThan(score("bg", "Background"));
    });

    it("should leave out a word that says nothing, unless it is all there is", () => {
      expect(score("the grid", "Grid")).toBeGreaterThan(0);
      expect(score("the", "Grid")).toBe(0);
    });

    it("should find what is written in another alphabet", () => {
      expect(score("скорость", "Моя скорость")).toBeGreaterThan(0);
    });

    it("should find nothing for nothing", () => {
      expect(score("", "Grid")).toBe(0);
      expect(score("~!", "Grid")).toBe(0);
    });
  });

  describe("a slip of a finger", () => {
    it.each([
      ["font", "fnot"],
      ["font", "fomt"],
      ["font", "foont"],
      ["font", "fnt"],
    ])("should be told between %s and %s", (first, second) => {
      expect(isSlip(first, second)).toBe(true);
      expect(isSlip(second, first)).toBe(true);
    });

    it("should be one and no more", () => {
      expect(isSlip("font", "fmmt")).toBe(false);
      expect(isSlip("font", "fo")).toBe(false);
    });
  });

  describe("the marks", () => {
    it.each([
      ["gri", "Show the grid", "Show the [gri]d"],
      ["size grid", "Grid size", "[Grid] [size]"],
      ["bckgr", "Background", "[B]a[ckgr]ound"],
      ["samp", "For SA-MP", "For [SA]-[MP]"],
      ["zebra", "Grid", "Grid"],
    ])("should be on the letters %s answers with in %s", (typed, title, marked) => {
      expect(mark(typed, title)).toBe(marked);
    });
  });

  describe("how near something comes", () => {
    it("should be nearer the more alike the words are", () => {
      const near = (typed: string, title: string): number => scoreNearness(toSearchable(title), toSearch(typed));

      expect(near("shaddows", "Shadow")).toBeGreaterThan(near("shaddows", "Grid"));
      expect(near("shaddows", "Grid")).toBe(0);
      expect(near("grid zebra", "Grid")).toBeGreaterThan(near("grid zebra", "Font"));
      expect(near("shaddows", "Shadow")).toBeGreaterThan(scoreNearness(toSearchable("Edge", "shadow"), toSearch("shaddows")));
    });
  });
});
