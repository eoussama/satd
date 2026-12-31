import type { ISheetToken } from "../../src/types/token.type.ts";

import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { tokenizeSheet } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Write the pieces of a sheet as their kinds and what they are written as, for a test to read
 *
 * @param source - The text of the sheet
 * @returns Each piece as its kind, a colon and its characters
 */
function kindsOf(source: string): Array<string> {
  return tokenizeSheet(source).tokens.map(token => `${token.kind}:${source.slice(token.start, token.end)}`);
}

/**
 * @description
 * Write the problems of the pieces of a sheet as their codes and what they lie on
 *
 * @param source - The text of the sheet
 * @returns Each problem as its code, a colon and the characters it lies on
 */
function problemsOf(source: string): Array<string> {
  return tokenizeSheet(source).problems.map(problem => `${problem.code}:${source.slice(problem.offset, problem.offset + problem.length)}`);
}

describe("tokenizeSheet", () => {
  it("should give no piece for an empty sheet, or one of blanks", () => {
    expect(tokenizeSheet("")).toEqual({ tokens: [], problems: [] });
    expect(tokenizeSheet(" \t\n\r\n ")).toEqual({ tokens: [], problems: [] });
  });

  it("should take a rule apart into its pieces", () => {
    expect(kindsOf("welcome {\n  text: \"Hi\";\n  position: 320 200;\n}")).toEqual([
      "word:welcome",
      "punctuation:{",
      "word:text",
      "punctuation::",
      "text:\"Hi\"",
      "punctuation:;",
      "word:position",
      "punctuation::",
      "number:320",
      "number:200",
      "punctuation:;",
      "punctuation:}",
    ]);
  });

  it("should tell where each piece stands, with lines and columns from 1", () => {
    const [first, second, third] = tokenizeSheet("a {\n  text: 1").tokens;

    expect(first).toEqual({ kind: "word", start: 0, end: 1, line: 1, column: 1, breaks: true, value: null });
    expect(second).toEqual({ kind: "punctuation", start: 2, end: 3, line: 1, column: 3, breaks: false, value: null });
    expect(third).toEqual({ kind: "word", start: 6, end: 10, line: 2, column: 3, breaks: true, value: null });
  });

  it("should count a tab as one column", () => {
    expect(tokenizeSheet("\t\ta").tokens[0]?.column).toBe(3);
  });

  it("should end a line at a line feed, at a carriage return and a line feed, and at a lone carriage return", () => {
    expect(tokenizeSheet("a\nb\r\nc\rd").tokens.map(token => [token.line, token.column, token.breaks])).toEqual([[1, 1, true], [2, 1, true], [3, 1, true], [4, 1, true]]);
  });

  it("should skip a U+FEFF at the very start, and count it", () => {
    const { problems, tokens } = tokenizeSheet("\uFEFFa");

    expect(problems).toEqual([]);
    expect(tokens).toEqual([{ kind: "word", start: 1, end: 2, line: 1, column: 2, breaks: true, value: null }]);
  });

  it("should tell a U+FEFF anywhere else as a character that starts nothing", () => {
    expect(problemsOf("a \uFEFF b")).toEqual(["unexpected-character:\uFEFF"]);
  });

  it("should take every space of Unicode for a blank, since none can be told from the one of ASCII by looking", () => {
    for (const space of "\u00A0\u1680\u2000\u2003\u200A\u202F\u205F\u3000") {
      expect(tokenizeSheet(`title${space}{${space}text:${space}"a${space}b";${space}}`), space.codePointAt(0)?.toString(16)).toEqual({
        problems: [],
        tokens: tokenizeSheet("title { text: \"a b\"; }").tokens.map(token => token.kind === "text" ? { ...token, value: `a${space}b` } : token),
      });
    }
  });

  it("should name a character that does not show by its number", () => {
    expect(tokenizeSheet("a \u200B b").problems[0]?.message).toBe("A character that does not show, U+200B, starts nothing a sheet has. It was skipped.");
  });

  describe("words", () => {
    it("should read a letter or an underscore, then letters, digits, underscores and hyphens", () => {
      expect(kindsOf("letter-size _a gMenu2 a--b x-")).toEqual(["word:letter-size", "word:_a", "word:gMenu2", "word:a--b", "word:x-"]);
    });

    it("should read a variable with no hyphen, so that a minus sign parts two of them", () => {
      expect(kindsOf("$gold $_a2 $a-1")).toEqual(["variable:$gold", "variable:$_a2", "variable:$a", "punctuation:-", "number:1"]);
    });

    it("should read a variable with the word of a palette and a point before its name", () => {
      expect(kindsOf("$Shop.gold $Los_Santos._a2, ($a.b-1)")).toEqual(["variable:$Shop.gold", "variable:$Los_Santos._a2", "punctuation:,", "punctuation:(", "variable:$a.b", "punctuation:-", "number:1", "punctuation:)"]);
      expect(kindsOf("$a.5 $a.b.c")).toEqual(["variable:$a", "number:.5", "variable:$a.b", "word:c"]);
      expect(problemsOf("$Shop. $a.b.c")).toEqual(["unexpected-character:.", "unexpected-character:."]);
    });

    it("should read an at-word", () => {
      expect(kindsOf("@group @name @font-face")).toEqual(["at-word:@group", "at-word:@name", "at-word:@font-face"]);
    });

    it("should read an at-word whose word starts with an underscore, as a word can", () => {
      expect(kindsOf("@_group { }")).toEqual(["at-word:@_group", "punctuation:{", "punctuation:}"]);
      expect(problemsOf("@_group { }")).toEqual([]);
    });

    it("should tell a dollar or an at sign that starts no name", () => {
      expect(problemsOf("$ @ $1 @2")).toEqual(["unexpected-character:$", "unexpected-character:@", "unexpected-character:$", "unexpected-character:@"]);
    });
  });

  describe("numbers", () => {
    it("should read digits, digits with a point and digits, and a point and digits", () => {
      const { tokens } = tokenizeSheet("320 0.48 .5 007");

      expect(tokens.map(token => [token.kind, token.value])).toEqual([["number", 320], ["number", 0.48], ["number", 0.5], ["number", 7]]);
    });

    it("should give a number no sign of its own", () => {
      expect(kindsOf("-5 +5")).toEqual(["punctuation:-", "number:5", "punctuation:+", "number:5"]);
    });

    it("should take a number that runs into a letter, an underscore, a point or a percent sign for no number, as one piece", () => {
      for (const run of ["12px", "50%", "1e5", "1.2.3", "5.", "4o", "1_000", "0.3px", "1.5e", ".5."]) {
        const { problems, tokens } = tokenizeSheet(run);

        expect(tokens, run).toEqual([{ kind: "invalid", start: 0, end: run.length, line: 1, column: 1, breaks: true, value: null }]);
        expect(problems.map(problem => [problem.code, problem.offset, problem.length]), run).toEqual([["invalid-number", 0, run.length]]);
      }
    });

    it("should say that a number has no unit and no exponent", () => {
      expect(tokenizeSheet("12px").problems[0]?.message).toBe("\"12px\" is not a number. A number is digits, with a point among them if it has a fraction: it has no unit and no exponent.");
    });

    it("should tell a point that starts no number", () => {
      expect(problemsOf("a . b")).toEqual(["unexpected-character:."]);
    });

    it("should read a number too long for any number as one that is not finite", () => {
      expect(tokenizeSheet("9".repeat(400)).tokens[0]?.value).toBe(Number.POSITIVE_INFINITY);
    });
  });

  describe("colors", () => {
    it("should read a hash and 3, 4, 6 or 8 digits", () => {
      const { tokens } = tokenizeSheet("#F80 #F80C #F2C14E #F2C14E80");

      expect(tokens.map(token => [token.kind, token.value])).toEqual([["color", 0xFF8800FF], ["color", 0xFF8800CC], ["color", 0xF2C14EFF], ["color", 0xF2C14E80]]);
    });

    it("should read 0x and 8 digits, before it takes the zero for a number", () => {
      expect(tokenizeSheet("0x000000B4").tokens.map(token => [token.kind, token.value])).toEqual([["color", 0x000000B4]]);
    });

    it("should take any other run after a hash or after 0x for no color, as one piece", () => {
      for (const run of ["#12345", "#", "#ggg", "#F2C14E800", "0xFF0000", "0x", "0xZZZZZZZZ", "0X000000B4", "#fff_"]) {
        const { problems, tokens } = tokenizeSheet(run);

        expect(tokens.map(token => token.kind), run).toEqual(["invalid"]);
        expect(problems.map(problem => [problem.code, problem.offset, problem.length]), run).toEqual([["invalid-color", 0, run.length]]);
      }
    });

    it("should say how many digits a color has, and why one after 0x has all eight", () => {
      expect(tokenizeSheet("#F2AA4").problems[0]?.message).toBe("\"#F2AA4\" is not a color. A color has 3, 4, 6 or 8 hexadecimal digits after the #.");
      expect(tokenizeSheet("0xFF0000").problems[0]?.message).toBe("\"0xFF0000\" is not a color. A color after 0x has all eight digits, 0xRRGGBBAA, since Pawn reads a shorter one as another color. Write # for one of six.");
    });

    it("should end a color where a semicolon or a blank stands", () => {
      expect(kindsOf("#fff;#000 ")).toEqual(["color:#fff", "punctuation:;", "color:#000"]);
    });
  });

  describe("texts", () => {
    it("should read a text with what it holds", () => {
      const { tokens } = tokenizeSheet(String.raw`"a \"b\" \\ \u{F1}"`);

      expect(tokens).toHaveLength(1);
      expect(tokens[0]?.kind).toBe("text");
      expect(tokens[0]?.value).toBe("a \"b\" \\ ñ");
    });

    it("should take comment marks and braces in a text for characters", () => {
      expect(kindsOf("\"// { /* } */\" a")).toEqual(["text:\"// { /* } */\"", "word:a"]);
    });

    it("should end a text that is not closed with its line, and tell", () => {
      const source = "text: \"Bank;\nposition";
      const { problems, tokens } = tokenizeSheet(source);

      expect(tokens.map(token => [token.kind, token.value])).toEqual([["word", null], ["punctuation", null], ["text", "Bank;"], ["word", null]]);
      expect(problems).toEqual([{
        code: "unterminated-text",
        severity: ESeverity.ERROR,
        message: "This text has no closing quote on its line. It was read up to the end of the line.",
        offset: 6,
        line: 1,
        column: 7,
        length: 6,
      }]);
    });

    it("should tell a backslash that escapes nothing where it stands, and keep it", () => {
      const { problems, tokens } = tokenizeSheet(String.raw`  "C:\Users"`);

      expect(tokens[0]?.value).toBe("C:\\Users");
      expect(problems).toEqual([{
        code: "invalid-escape",
        severity: ESeverity.ERROR,
        message: "A backslash starts an escape, and \\U is none. It was kept as a backslash: write \\\\ for one.",
        offset: 5,
        line: 1,
        column: 6,
        length: 2,
      }]);
    });

    it("should tell 300,000 backslashes that escape nothing in one text, each where it stands", () => {
      const { problems, tokens } = tokenizeSheet(`"${"\\q".repeat(300000)}"`);

      expect(problems).toHaveLength(300000);
      expect(problems.at(-1)).toMatchObject({ code: "invalid-escape", offset: 599999, line: 1, column: 600000, length: 2 });
      expect(tokens[0]?.value).toHaveLength(600000);
    });

    it("should tell a text between single quotes as one piece that is no value", () => {
      expect(kindsOf("text: 'Hello world';")).toEqual(["word:text", "punctuation::", "invalid:'Hello world'", "punctuation:;"]);
      expect(problemsOf("text: 'Hello world';")).toEqual(["invalid-text:'Hello world'"]);
      expect(tokenizeSheet("'a'").problems[0]?.message).toBe("A text is written between double quotes.");
    });

    it("should end a text between single quotes with its line when it is not closed", () => {
      expect(kindsOf("'open\nnext")).toEqual(["invalid:'open", "word:next"]);
    });
  });

  describe("punctuation", () => {
    it("should read each mark as a piece of its own", () => {
      expect(kindsOf("{}:;,()+-*/")).toEqual(["{", "}", ":", ";", ",", "(", ")", "+", "-", "*", "/"].map(mark => `punctuation:${mark}`));
    });

    it("should tell a run of characters that start nothing as one problem, and skip it", () => {
      const source = "a !=&^% b";
      const { problems, tokens } = tokenizeSheet(source);

      expect(tokens.map(token => source.slice(token.start, token.end))).toEqual(["a", "b"]);
      expect(problems).toEqual([{
        code: "unexpected-character",
        severity: ESeverity.ERROR,
        message: "!=&^% starts nothing a sheet has. It was skipped.",
        offset: 2,
        line: 1,
        column: 3,
        length: 5,
      }]);
    });

    it("should tell 200,000 characters that start nothing as one problem", () => {
      expect(tokenizeSheet(`a { text: ${"!".repeat(200000)}`).problems).toHaveLength(1);
    });

    it("should end such a run where a piece starts", () => {
      expect(kindsOf("!!a ??{ ~~1")).toEqual(["word:a", "punctuation:{", "number:1"]);
      expect(problemsOf("!!a ??{ ~~1")).toEqual(["unexpected-character:!!", "unexpected-character:??", "unexpected-character:~~"]);
    });

    it("should take a letter outside ASCII for a character that starts nothing", () => {
      expect(problemsOf("niño")).toEqual(["unexpected-character:ñ"]);
      expect(kindsOf("niño")).toEqual(["word:ni", "word:o"]);
    });
  });

  describe("comments", () => {
    it("should read a comment to the end of its line", () => {
      expect(kindsOf("a // b { c\nd")).toEqual(["word:a", "comment:// b { c", "word:d"]);
    });

    it("should read a comment between a slash and an asterisk over any number of lines", () => {
      expect(kindsOf("a /* b\n c\r\n d */ e")).toEqual(["word:a", "comment:/* b\n c\r\n d */", "word:e"]);
    });

    it("should not nest such comments", () => {
      expect(kindsOf("/* a /* b */ c */")).toEqual(["comment:/* a /* b */", "word:c", "punctuation:*", "punctuation:/"]);
    });

    it("should count the lines a comment runs over", () => {
      const { tokens } = tokenizeSheet("/* a\n b\r\n c */ d\ne");

      expect(tokens.map(token => [token.line, token.column])).toEqual([[1, 1], [3, 7], [4, 1]]);
    });

    it("should not take a line that ends in a comment for one that ends between two pieces", () => {
      const { tokens } = tokenizeSheet("a /* x\n y */ b // z\nc");

      expect(tokens.filter(token => token.kind !== "comment").map(token => token.breaks)).toEqual([true, false, true]);
    });

    it("should end a comment that nothing closes with its own line, and tell", () => {
      const source = "a /* open\nb { }";

      expect(kindsOf(source)).toEqual(["word:a", "comment:/* open", "word:b", "punctuation:{", "punctuation:}"]);
      expect(tokenizeSheet(source).problems).toEqual([{
        code: "unterminated-comment",
        severity: ESeverity.ERROR,
        message: "This comment is not closed. It was taken to end with its line.",
        offset: 2,
        line: 1,
        column: 3,
        length: 2,
      }]);
    });

    it("should close a comment that opens right before the last asterisk and slash of the sheet", () => {
      expect(kindsOf("/**/")).toEqual(["comment:/**/"]);
      expect(kindsOf("/* a */ /* b */")).toEqual(["comment:/* a */", "comment:/* b */"]);
      expect(problemsOf("/*/")).toEqual(["unterminated-comment:/*"]);
      expect(problemsOf("/* a */ /* b")).toEqual(["unterminated-comment:/*"]);
    });

    it("should end 200,000 comments that nothing closes, each with its line, without looking through the sheet for each", () => {
      const { problems, tokens } = tokenizeSheet("/* open\n".repeat(200000));

      expect(tokens).toHaveLength(200000);
      expect(problems).toHaveLength(200000);
    });

    it("should take a slash alone for a mark", () => {
      expect(kindsOf("1 / 2")).toEqual(["number:1", "punctuation:/", "number:2"]);
    });
  });

  it("should give pieces that follow one another and never lie over one another", () => {
    const source = "@group g { origin: 1 2; a { text: \"x\"; color: #fff; } } // end\n$x: (1 + 2);";
    const tokens: ReadonlyArray<ISheetToken> = tokenizeSheet(source).tokens;

    tokens.forEach((token, index) => {
      expect(token.end).toBeGreaterThan(token.start);
      expect(token.start).toBeGreaterThanOrEqual(tokens[index - 1]?.end ?? 0);
    });
  });
});
