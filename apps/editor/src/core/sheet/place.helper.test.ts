import { describe, expect, it } from "vitest";

import { findPicked } from "./place.helper.ts";
import { readSheet } from "./reading.helper.ts";



const SOURCE = `$gold: gold;

@group {
  origin: 1 1;

  title {
    text: "Bank";
  } // the title

  a { shadow: 1; } b { shadow: 2; }
}
`;

describe("the TextDraws of a stretch of the text", () => {
  const reading = readSheet(SOURCE);
  const at = (find: string, to: string = find): Array<string> => findPicked(reading, SOURCE.indexOf(find), SOURCE.indexOf(to));

  it("should be the one whose rule a caret is in, on its name, between its braces and on either side of them", () => {
    expect(at("title")).toEqual(["title"]);
    expect(at("Bank")).toEqual(["title"]);
    expect(at(" // the")).toEqual(["title"]);
    expect(at("1; } b")).toEqual(["a"]);
    expect(at("2; }")).toEqual(["b"]);
  });

  it("should be the one whose line a caret is on, before its name and after its brace", () => {
    expect(at("  title")).toEqual(["title"]);
    expect(at("the title")).toEqual(["title"]);
  });

  it("should be each a selection goes over", () => {
    expect(at("Bank", "shadow: 2")).toEqual(["title", "a", "b"]);
    expect(at("origin", "title {")).toEqual(["title"]);
    expect(at("@group", "origin")).toEqual([]);
  });

  it("should be none outside of every rule", () => {
    expect(at("$gold")).toEqual([]);
    expect(at("origin")).toEqual([]);
    expect(at("\n\n  a {")).toEqual(["title"]);
    expect(at("\n  a {")).toEqual([]);
    expect(findPicked(readSheet(""), 0, 0)).toEqual([]);
  });
});
