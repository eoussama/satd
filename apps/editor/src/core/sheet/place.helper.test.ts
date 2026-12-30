import { describe, expect, it } from "vitest";

import { findPicked, findPickedGroups } from "./place.helper.ts";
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

describe("the groups of a stretch of the text", () => {
  const source = `@group panel {
  origin: 1 1;

  title { }

  @group "my rows" {
    row { }
  }
}

@group empty {
}
`;
  const reading = readSheet(source);
  const at = (find: string, to: string = find): Array<string> => findPickedGroups(reading, source.indexOf(find), source.indexOf(to));

  it("should be the one whose own lines a caret is on, the innermost where two are", () => {
    expect(at("panel")).toEqual(["panel"]);
    expect(at("origin")).toEqual(["panel"]);
    expect(at("  @group")).toEqual(["my rows"]);
    expect(at("}\n}\n")).toEqual(["my rows"]);
    expect(at("}\n\n@group empty")).toEqual(["panel"]);
  });

  it("should be each a selection goes over whole", () => {
    expect(at("@group panel", "@group empty")).toEqual(["panel", "my rows"]);
    expect(at("title", "@group empty")).toEqual(["my rows"]);
    expect(at("@group panel", "row {")).toEqual([]);
  });

  it("should be none elsewhere, nor one the document does not have", () => {
    expect(at("\n  title")).toEqual([]);
    expect(at("\n\n@group empty")).toEqual(["panel"]);
    expect(at("empty")).toEqual([]);
    expect(findPickedGroups(readSheet(""), 0, 0)).toEqual([]);
  });
});
