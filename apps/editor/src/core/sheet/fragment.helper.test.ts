import { describe, expect, it } from "vitest";

import { WRITTEN_SHEET } from "../../test/sheet.ts";
import { createFragment, listGroupsAround } from "./fragment.helper.ts";
import { readSheet } from "./reading.helper.ts";



describe("a part of a text as a text of its own", () => {
  const reading = readSheet(WRITTEN_SHEET);

  it("should have the groups around it, with what they share and the named values that are used, worked out", () => {
    const { depth, range, source } = createFragment(reading, 1, "a { position: 0 $twice; }", { unit: "\t" });

    expect(source).toBe("\t//\n$twice: 36;\n@group {\norigin: 200.5 140;\nshadow: 1;\n@group {\norigin: 8 26;\nletter-size: 0.25 1;\na { position: 0 $twice; }\n}}");
    expect(source.slice(range.start, range.end)).toBe("a { position: 0 $twice; }");
    expect(depth).toBe(2);
  });

  it("should have every name when it uses one there is none of, and one that holds nothing as one that holds nothing", () => {
    expect(createFragment(reading, null, "a { color: $gld; }").source).toBe("  //\n$gold: #F2C14EFF;\n$row: 18;\n$broken:;\n$twice: 36;\na { color: $gld; }\n");
    expect(createFragment(reading, null, "a { color: $broken; }").source).toBe("  //\n$broken:;\na { color: $broken; }\n");
  });

  it("should write what a name holds as what it is", () => {
    const held = readSheet("$text: \"a\\\"b\"; $word: left; $low: -0.5; a { }");

    expect(createFragment(held, null, "$text $word $low").source).toBe("  //\n$text: \"a\\\"b\";\n$word: left;\n$low: -0.5;\n$text $word $low\n");
  });

  it("should have around it what it is to be written into with", () => {
    const { range, source } = createFragment(reading, null, "a { ", { indent: "    ", lent: "\n}" });

    expect(source).toBe("  //\n    a { \n}\n");
    expect(source.slice(range.start, range.end)).toBe("a { ");
  });

  it("should list the groups around something, the outermost first", () => {
    expect(listGroupsAround(reading, 1)).toEqual([0, 1]);
    expect(listGroupsAround(reading, null)).toEqual([]);
  });
});
