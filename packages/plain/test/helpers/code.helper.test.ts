import { describe, expect, it } from "vitest";

import { toPlainScript, toPlainSheet } from "../../src/index.ts";



describe("what is meant by the text of a document that is pasted or read", () => {
  it("should be itself where it is of ASCII, with its tabs and its line ends", () => {
    const source = "title {\r\n\ttext: \"a\\\"b\"; // it's\r\n}\r\n";

    expect(toPlainSheet(source)).toBe(source);
  });

  it("should have a space for a tab in a text, and keep the tabs around it", () => {
    expect(toPlainSheet("\ta {\ttext: \"b\tc\";\t// \"d\te\"\n\t}")).toBe("\ta {\ttext: \"b c\";\t// \"d\te\"\n\t}");
    expect(toPlainSheet("b\tc", true)).toBe("b c");
  });

  it("should have plain spaces, quotes and signs around its texts", () => {
    expect(toPlainSheet("title\u00A0{\n\u00A0\u00A0text\uFF1A \u201CHello\u201D\uFF1B\n\tposition: \u221210\u202F5;\u200B\n}")).toBe("title {\n  text: \"Hello\";\n\tposition: -10 5;\n}");
  });

  it("should have a minus for a long dash too, which is two hyphens in a text and in Pawn", () => {
    expect(toPlainSheet("position: \u201410 \u201320; text: \"a \u2014 b\";")).toBe("position: -10 -20; text: \"a -- b\";");
    expect(toPlainScript("count\u2014;")).toBe("count--;");
  });

  it("should have what is meant in its texts too, with a backslash in front of a quote that would end one", () => {
    expect(toPlainSheet("text: \"Say \u201Chi\u201D, it\u2019s\u00A05\u2026\";")).toBe("text: \"Say \\\"hi\\\", it's 5...\";");
    expect(toPlainSheet("text: \u201CIt\u2019s \u2018ok\u2019\u201D;")).toBe("text: \"It's 'ok'\";");
    expect(toPlainSheet("text: \"a\uFF3Cb\tc\u2028d\";\u00A0")).toBe("text: \"a\\\\b c d\"; ");
    expect(toPlainSheet("text: \"e\u0301te\u0301\";")).toBe("text: \"\u00E9t\u00E9\";");
  });

  it("should take a text for closed by the quote it has, whichever of the two is a curly one", () => {
    expect(toPlainSheet("text: \"Hello\u201D;\nshadow: 1;")).toBe("text: \"Hello\";\nshadow: 1;");
    expect(toPlainSheet("text: \u201CHello\";\nshadow: 1;")).toBe("text: \"Hello\";\nshadow: 1;");
    expect(toPlainSheet("text: \u201CHello\n\u00A0shadow: 1;")).toBe("text: \"Hello\n shadow: 1;");
  });

  it("should keep what is written as an escape, which is meant", () => {
    expect(toPlainSheet("text: \"a\\u{A0}b\\u{201C}\\\"\u00A0\\\\\";")).toBe("text: \"a\\u{A0}b\\u{201C}\\\" \\\\\";");
    expect(toPlainSheet("text: \"open\u00A0\\\"")).toBe("text: \"open \\\"");
  });

  it("should leave comments as they are", () => {
    expect(toPlainSheet("// it\u2019s \u201Cthis\u201D \u2014\na\u00A0{ } /* \u201C\n\u2014 */\u00A0b { }")).toBe("// it\u2019s \u201Cthis\u201D \u2014\na { } /* \u201C\n\u2014 */ b { }");
    expect(toPlainSheet("/* open \u201Ca\nb\u00A0{ }")).toBe("/* open \u201Ca\nb { }");
  });

  it("should go on in a text whose first quote stands before it", () => {
    expect(toPlainSheet("\u201Chi\u201D", true)).toBe("\\\"hi\\\"");
    expect(toPlainSheet("\u201Chi\u201D\"; color:\u00A0\u201Ca\u201D;", true)).toBe("\\\"hi\\\"\"; color: \"a\";");
    expect(toPlainSheet("\u00E9\n\u201Chi\u201D", true)).toBe("\u00E9\n\"hi\"");
  });

  it("should be JSON again where a page changed it", () => {
    const json = "\uFEFF{\n\u00A0\u00A0\u201Cname\u201D:\u00A0\u201CSay \\\"hi\\\"\u201D,\n\u00A0\u00A0\u201Cy\u201D: \u22122.5\n}";

    expect(JSON.parse(toPlainSheet(json))).toEqual({ name: "Say \"hi\"", y: -2.5 });
  });
});

describe("what is meant by a script that is pasted or read", () => {
  it("should be itself where it is of ASCII", () => {
    const source = "a = TextDrawCreate(1.0, 2.0, \"\\\"x\\\"\"); // '\"'\r\nnew c = '\"';\r\n";

    expect(toPlainScript(source)).toBe(source);
  });

  it("should keep the bytes its texts have, which Windows shows as quotes, dashes and spaces and the game as letters", () => {
    const text = "TextDrawCreate(1.0, 2.0, \"\u0093\u0092\u2019 \u201C\u201D\u2013\u2026\u00A0\u00AD\u00B4\u02DC\u00AB\u0081\")";

    expect(toPlainScript(text)).toBe(text);
  });

  it("should have what is meant in the code around its texts, and in the texts too where that shows that a page changed it all", () => {
    expect(toPlainScript("a\u00A0= TextDrawCreate(1.0,\u00A02.0, \"It\u2019s\u00A0on\u2026\");")).toBe("a = TextDrawCreate(1.0, 2.0, \"It's on...\");");
    expect(toPlainScript("a = TextDrawCreate(1.0, \u22122.0, \u201CSay \u2018hi\u2019\u201D);")).toBe("a = TextDrawCreate(1.0, -2.0, \"Say 'hi'\");");
    expect(toPlainScript("TextDrawCreate\uFF081.0\uFF0C 2.0, \"a\"\uFF09\uFF1B")).toBe("TextDrawCreate(1.0, 2.0, \"a\");");
  });

  it("should leave out of its texts what no byte stands for and nobody sees, and have a letter in one piece", () => {
    expect(toPlainScript("TextDrawCreate(1.0, 2.0, \"a\u200Bb\u2009c e\u0301 \uFF21\")")).toBe("TextDrawCreate(1.0, 2.0, \"ab c \u00E9 A\")");
  });

  it("should not take what a comment or a character has for a sign of a page, nor for the start of a text", () => {
    const source = "// it\u2019s \u201Cfine\u201D\nif (c == '\"') a = TextDrawCreate(1.0, 2.0, \"\u2019\u00A0\"); /* \u2014 \" */";

    expect(toPlainScript(source)).toBe(source);
  });

  it("should go on over a line that a backslash joins to the next, and take all the rest for a comment that nothing closes", () => {
    expect(toPlainScript("x(\"a\\\n\u2019b\");")).toBe("x(\"a\\\n\u2019b\");");
    expect(toPlainScript("x(\"a\\\r\n\u2019b\"); /* \u00A0")).toBe("x(\"a\\\r\n\u2019b\"); /* \u00A0");
  });

  it("should take no time to speak of for a script of a large size", () => {
    const source = "PlayerTextDrawSetString(playerid, hud[playerid][0], \"Caf\u00E9 ~n~ \\\"x\\\"\"); // d\u00E9j\u00E0\r\n".repeat(20_000);
    const start = performance.now();

    expect(toPlainScript(source).length).toBeGreaterThan(1_000_000);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
