import { describe, expect, it } from "vitest";

import { PAINTED_SHEET, WRITTEN_SHEET } from "../../test/sheet.ts";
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

  it("should have all the palettes where it uses a color of one, or is to be given one, with the named values that take a name from them", () => {
    const painted = readSheet(`${PAINTED_SHEET}\n$mint: 3;\n`);
    const palettes = "@palette \"Los Santos\" {\n$amber: #F2C14EFF;\n$ink: #10141FE0;\n$half:;\n}\n@palette Shop {\n$ink: #FF0000FF;\n$mint: #5FD3A1FF;\n}\n";

    expect(createFragment(painted, null, "a { color: $amber 5; }").source).toBe(`  //\n${palettes}$mint: 3;\na { color: $amber 5; }\n`);
    expect(createFragment(painted, null, "a { color: $gold; }").source).toBe(`  //\n${palettes}$gold: $amber;\n$mint: 3;\na { color: $gold; }\n`);
    expect(createFragment(painted, null, "a { }", { isFollowing: true }).source).toBe(`  //\n${palettes}$mint: 3;\na { }\n`);
    expect(createFragment(painted, null, "a { shadow: $row; }").source).toBe("  //\n$row: 18;\na { shadow: $row; }\n");
  });

  it("should have the settings of a prefab where one is named or taken, each as it is held, with the palettes they follow", () => {
    const block = "@palette Shop {\n  $gold: #F2C14EFF;\n}\n@settings {\n  $accent: $gold;\n  $bad: ;\n}\n$title: $accent;\n$row: 18;\na { }\n";
    const held = "@palette Shop {\n$gold: #F2C14EFF;\n}\n@settings {\n$accent: $gold;\n$bad:;\n}\n";

    expect(createFragment(readSheet(block), null, "a { color: $accent; }").source).toBe(`  //\n${held}a { color: $accent; }\n`);
    expect(createFragment(readSheet(block), null, "a { color: $title; }").source).toBe(`  //\n${held}$title: $accent;\na { color: $title; }\n`);
    expect(createFragment(readSheet(block), null, "a { }", { isFollowing: true }).source).toBe(`  //\n${held}a { }\n`);
    expect(createFragment(readSheet(block), null, "a { shadow: $row; }").source).toBe("  //\n$row: 18;\na { shadow: $row; }\n");
    expect(createFragment(readSheet("@settings { $a: 5 0 9; }\na { }"), null, "a { shadow: $a; }").source).toBe("  //\n@settings {\n$a: 5 0 9;\n}\na { shadow: $a; }\n");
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
