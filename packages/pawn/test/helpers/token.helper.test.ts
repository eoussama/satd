import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { EPawnTokenKind } from "../../src/enums/token-kind.enum.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Take code apart and give the text of its pieces
 *
 * @param source - The code
 * @returns The pieces as written
 */
function texts(source: string): Array<string> {
  return tokenize(source).tokens.map(token => token.text);
}

/**
 * @description
 * Take code apart and give the text of its comments
 *
 * @param source - The code
 * @returns The comments as written
 */
function comments(source: string): Array<string> {
  return tokenize(source).comments.map(comment => source.slice(comment.start, comment.end));
}

/**
 * @description
 * Take code apart and give the kind of its pieces
 *
 * @param source - The code
 * @returns The kinds
 */
function kinds(source: string): Array<string> {
  return tokenize(source).tokens.map(token => token.kind);
}

describe("tokenize", () => {
  it("should take a call apart into its name, its brackets, its arguments and its commas", () => {
    expect(texts("TextDrawFont(td, 1);")).toEqual(["TextDrawFont", "(", "td", ",", "1", ")", ";"]);
    expect(kinds("TextDrawFont(td, 1);")).toEqual([
      EPawnTokenKind.IDENTIFIER,
      EPawnTokenKind.PUNCTUATOR,
      EPawnTokenKind.IDENTIFIER,
      EPawnTokenKind.PUNCTUATOR,
      EPawnTokenKind.NUMBER,
      EPawnTokenKind.PUNCTUATOR,
      EPawnTokenKind.PUNCTUATOR,
    ]);
  });

  it("should tell where each piece stands", () => {
    expect(tokenize("td = 12;").tokens).toEqual([
      { kind: EPawnTokenKind.IDENTIFIER, text: "td", start: 0, end: 2, line: 0 },
      { kind: EPawnTokenKind.PUNCTUATOR, text: "=", start: 3, end: 4, line: 0 },
      { kind: EPawnTokenKind.NUMBER, text: "12", start: 5, end: 7, line: 0 },
      { kind: EPawnTokenKind.PUNCTUATOR, text: ";", start: 7, end: 8, line: 0 },
    ]);
  });

  it("should read the same pieces whatever the spacing", () => {
    expect(texts("TextDrawFont  (  td\t,\n1 )\r\n;")).toEqual(texts("TextDrawFont(td,1);"));
  });

  it("should read every form of number as one piece, without its sign", () => {
    expect(texts("320.0 -5.5 1_000.0 1.0e2 1.0e-7 0xFF0000FF 0xff_00 0b101 -1 42")).toEqual(["320.0", "-", "5.5", "1_000.0", "1.0e2", "1.0e-7", "0xFF0000FF", "0xff_00", "0b101", "-", "1", "42"]);
    expect(kinds("320.0 0xFF 0b1 7").every(kind => kind === EPawnTokenKind.NUMBER)).toBe(true);
  });

  it("should not take a point with no digit after it into a number", () => {
    expect(texts("6.")).toEqual(["6", "."]);
    expect(texts("td.x")).toEqual(["td", ".", "x"]);
    expect(texts("1..5")).toEqual(["1", "..", "5"]);
  });

  it("should read names with underscores, digits and at signs", () => {
    expect(texts("g_Hud E_HUD_CLOCK Textdraw0 @cb _ @")).toEqual(["g_Hud", "E_HUD_CLOCK", "Textdraw0", "@cb", "_", "@"]);
    expect(kinds("g_Hud _ @")).toEqual([EPawnTokenKind.IDENTIFIER, EPawnTokenKind.IDENTIFIER, EPawnTokenKind.IDENTIFIER]);
  });

  it("should read two names with two colons between them as the one name a script makes of them", () => {
    expect(texts("Text:JB::Logo[i] = a::b::c;")).toEqual(["Text", ":", "JB::Logo", "[", "i", "]", "=", "a::b::c", ";"]);
    expect(kinds("JB::Logo")).toEqual([EPawnTokenKind.IDENTIFIER]);
    expect(texts("#define JB:: JB_")).toEqual(["#", "define", "JB", "::", "JB_"]);
  });

  it("should split a tag from what it tags at the colon", () => {
    expect(texts("new Text: Text_Global[18];")).toEqual(["new", "Text", ":", "Text_Global", "[", "18", "]", ";"]);
    expect(texts("bool:1")).toEqual(["bool", ":", "1"]);
  });

  it("should read an operator of several characters as one piece", () => {
    expect(texts("a >>>= b <<= c >>= d >>> e ... f")).toEqual(["a", ">>>=", "b", "<<=", "c", ">>=", "d", ">>>", "e", "...", "f"]);
    expect(texts("a==b!=c<=d>=e&&f||g++ --h")).toEqual(["a", "==", "b", "!=", "c", "<=", "d", ">=", "e", "&&", "f", "||", "g", "++", "--", "h"]);
    expect(texts("a+=1 b-=1 c*=1 d/=1 e%=1 f&=1 g|=1 h^=1 i<<1 j>>1 k:: 1")).toEqual(["a", "+=", "1", "b", "-=", "1", "c", "*=", "1", "d", "/=", "1", "e", "%=", "1", "f", "&=", "1", "g", "|=", "1", "h", "^=", "1", "i", "<<", "1", "j", ">>", "1", "k", "::", "1"]);
  });

  it("should read anything else one character at a time", () => {
    expect(texts("a = b ? c : $ ` ñ #")).toEqual(["a", "=", "b", "?", "c", ":", "$", "`", "ñ", "#"]);
  });

  describe("comments", () => {
    it("should pass over a comment that runs to the end of its line", () => {
      expect(texts("a // TextDrawFont(td, 1);\nb")).toEqual(["a", "b"]);
      expect(texts("a // b")).toEqual(["a"]);
      expect(texts("// only")).toEqual([]);
    });

    it("should pass over a comment between a slash with an asterisk and an asterisk with a slash, wherever it is", () => {
      expect(texts("TextDrawFont(td, /* the font */ 1);")).toEqual(["TextDrawFont", "(", "td", ",", "1", ")", ";"]);
      expect(texts("a /* b\nc\r\nd */ e")).toEqual(["a", "e"]);
      expect(texts("a/**/b")).toEqual(["a", "b"]);
    });

    it("should tell where the comments of both kinds are, before, between and after the pieces", () => {
      expect(tokenize("// a\r\nb /* c */ d // e").comments).toEqual([{ start: 0, end: 4 }, { start: 8, end: 15 }, { start: 18, end: 22 }]);
      expect(comments("/* 1\n2 */ a /**/ b //\nc // d /* e\n/* f // g */")).toEqual(["/* 1\n2 */", "/**/", "//", "// d /* e", "/* f // g */"]);
      expect(comments("a = b / c; d /= 2;")).toEqual([]);
    });

    it("should tell where a comment that is never closed is, which is to the end of the code", () => {
      expect(comments("a // b\n/* c\nd")).toEqual(["// b", "/* c\nd"]);
    });

    it("should not take what looks like a comment inside a string for one", () => {
      expect(comments("\"http://x\" '//' \"/* not */\"")).toEqual([]);
      expect(texts("\"http://x\" a")).toEqual(["\"http://x\"", "a"]);
      expect(texts("\"/* not */\" a")).toEqual(["\"/* not */\"", "a"]);
    });

    it("should not take a quote inside a comment for the start of a string", () => {
      expect(texts("a // it's \"here\nb")).toEqual(["a", "b"]);
      expect(texts("a /* \" */ b")).toEqual(["a", "b"]);
    });

    it("should tell of a comment that is never closed, and read nothing after it", () => {
      const { tokens, issues } = tokenize("a /* b\nc");

      expect(tokens.map(token => token.text)).toEqual(["a"]);
      expect(issues).toEqual([{
        code: EPawnIssueCode.UNTERMINATED_COMMENT,
        severity: ESeverity.WARNING,
        textdrawId: null,
        range: { start: 2, end: 8 },
        isGuess: false,
        message: "A comment that starts with /* is never closed, so nothing after it is read.",
      }]);
    });

    it("should not close a comment with the slash that opens it", () => {
      expect(tokenize("/*/ a").issues).toHaveLength(1);
      expect(texts("/*/ a */ b")).toEqual(["b"]);
    });
  });

  describe("strings", () => {
    it("should read a string as one piece, whatever it holds", () => {
      expect(texts("f(\"a, b); c\")")).toEqual(["f", "(", "\"a, b); c\"", ")"]);
      expect(kinds("\"a\"")).toEqual([EPawnTokenKind.STRING]);
    });

    it("should not end a string at a quote behind a backslash", () => {
      expect(texts("\"say \\\"hi\\\"\" x")).toEqual(["\"say \\\"hi\\\"\"", "x"]);
      expect(texts("\"a\\\\\" x")).toEqual(["\"a\\\\\"", "x"]);
    });

    it("should read a packed string and a raw string with what stands before their quote", () => {
      expect(texts("!\"a\" \\\"b\" !\\\"c\" \\!\"d\"")).toEqual(["!\"a\"", "\\\"b\"", "!\\\"c\"", "\\!\"d\""]);
      expect(kinds("!\"a\" \\\"b\" !\\\"c\" \\!\"d\"").every(kind => kind === EPawnTokenKind.STRING)).toBe(true);
    });

    it("should end a raw string at its first quote, backslash or not", () => {
      expect(texts("\\\"C:\\dir\\\" x")).toEqual(["\\\"C:\\dir\\\"", "x"]);
    });

    it("should not take an exclamation mark that negates for the start of a string", () => {
      expect(texts("!a")).toEqual(["!", "a"]);
      expect(texts("!!\"a\"")).toEqual(["!", "!\"a\""]);
    });

    it("should read two strings side by side as two pieces", () => {
      expect(texts("\"a\" \"b\"")).toEqual(["\"a\"", "\"b\""]);
    });

    it("should read a character constant as one piece", () => {
      expect(texts("'a' '\\'' '\"' '\\\\' x")).toEqual(["'a'", "'\\''", "'\"'", "'\\\\'", "x"]);
      expect(kinds("'a'")).toEqual([EPawnTokenKind.CHARACTER]);
    });

    it("should tell of a string that is not closed on its line, and go on with the next line", () => {
      const { tokens, issues } = tokenize("a = \"open\nb = 'x\r\nc");

      expect(tokens.map(token => token.text)).toEqual(["a", "=", "\"open", "b", "=", "'x", "c"]);
      expect(issues.map(issue => [issue.code, issue.range])).toEqual([
        [EPawnIssueCode.UNTERMINATED_STRING, { start: 4, end: 9 }],
        [EPawnIssueCode.UNTERMINATED_STRING, { start: 14, end: 16 }],
      ]);
    });

    it("should tell of a string the code ends in", () => {
      expect(tokenize("\"open").issues).toHaveLength(1);
      expect(tokenize("\"open\\").issues).toHaveLength(1);
      expect(tokenize("\"open\\").tokens).toEqual([{ kind: EPawnTokenKind.STRING, text: "\"open\\", start: 0, end: 6, line: 0 }]);
    });
  });

  describe("lines", () => {
    it("should count the lines, whatever ends them", () => {
      expect(tokenize("a\nb\r\nc\rd\n\ne").tokens.map(token => token.line)).toEqual([0, 1, 2, 3, 5]);
    });

    it("should count the lines of a comment", () => {
      expect(tokenize("a /* 1\n2\n3 */ b\nc").tokens.map(token => token.line)).toEqual([0, 2, 3]);
    });

    it("should take lines joined by a backslash for one line", () => {
      const { tokens } = tokenize("#define HUD \\\n    320.0 + \\  \r\n 5.0\nnext");

      expect(tokens.map(token => token.text)).toEqual(["#", "define", "HUD", "320.0", "+", "5.0", "next"]);
      expect(tokens.map(token => token.line)).toEqual([0, 0, 0, 0, 0, 0, 1]);
    });

    it("should read a string that goes on over a joined line as one piece", () => {
      const { tokens, issues } = tokenize("f(\"Hello \\\n   world\", 1)");

      expect(tokens.map(token => token.text)).toEqual(["f", "(", "\"Hello \\\n   world\"", ",", "1", ")"]);
      expect(issues).toEqual([]);
    });
  });

  describe("messages", () => {
    it("should pass over the message of a #warning or of an #error, which is not code", () => {
      const { tokens, issues } = tokenize("#warning This isn't done, \"fix\" it (soon\n#error Don't compile\nnext");

      expect(tokens.map(token => token.text)).toEqual(["#", "warning", "#", "error", "next"]);
      expect(tokens.map(token => token.line)).toEqual([0, 0, 1, 1, 2]);
      expect(issues).toEqual([]);
    });

    it("should pass over a message on the first and on the last line of the code", () => {
      expect(texts("#error it's over")).toEqual(["#", "error"]);
      expect(texts("  # warning it's a start")).toEqual(["#", "warning"]);
    });

    it("should take a comment in a message for one, whatever quotes stand around it, as the compiler does", () => {
      expect(comments("#warning isn't at http://x \"a\"\nb // c")).toEqual(["//x \"a\"", "// c"]);
      expect(comments("#error a \"b /* c\" */ d // e")).toEqual(["/* c\" */", "// e"]);
      expect(texts("#error a /* b */ don't\nc")).toEqual(["#", "error", "c"]);
    });

    it("should end a message where a comment in it goes on to another line, and read the code after that", () => {
      const { tokens } = tokenize("#warning a /* don't\n */ new b;\nc");

      expect(tokens.map(token => token.text)).toEqual(["#", "warning", "new", "b", ";", "c"]);
      expect(tokens.map(token => token.line)).toEqual([0, 0, 1, 1, 1, 2]);
    });

    it("should go on with a message over a joined line", () => {
      expect(texts("#warning a \\\n  don't\nb")).toEqual(["#", "warning", "b"]);
      expect(tokenize("#warning a \\\n  don't\nb").issues).toEqual([]);
    });

    it("should not take the two words for a message anywhere else", () => {
      expect(texts("x = warning + error;")).toEqual(["x", "=", "warning", "+", "error", ";"]);
      expect(texts("f(\"a\" #warning b)")).toEqual(["f", "(", "\"a\"", "#", "warning", "b", ")"]);
      expect(texts("#\nwarning it")).toEqual(["#", "warning", "it"]);
      expect(texts("#define warning it")).toEqual(["#", "define", "warning", "it"]);
      expect(texts("warning it")).toEqual(["warning", "it"]);
    });
  });

  it("should give nothing for code that is empty, or only blanks and comments", () => {
    expect(tokenize("")).toEqual({ tokens: [], comments: [], issues: [] });
    expect(tokenize(" \t\r\n // a\n/* b */\n")).toEqual({ tokens: [], comments: [{ start: 5, end: 9 }, { start: 10, end: 17 }], issues: [] });
  });

  it("should give back every character that is not a blank or a comment, in place", () => {
    const source = "new Text:td = TextDrawCreate(320.0, 240.0, \"a \\\"b\\\"\"); // c\nTextDrawFont(td, 0x1);";
    const { tokens } = tokenize(source);

    for (const token of tokens) {
      expect(source.slice(token.start, token.end)).toBe(token.text);
    }

    expect(tokens.map(token => token.text).join("")).toBe(source.replace(/\/\/ c|\s/g, "").replace("\"a\\\"b\\\"\"", "\"a \\\"b\\\"\""));
  });

  it("should never fail, whatever it is given", () => {
    for (const source of ["\\", "\\\n", "'", "\"", "/*", "/", "*/", "!\\", "\\!", "0x", "1.", "\uD83D\uDE00", "\0", "a\\b", "#\\\n\\\n"]) {
      expect(() => tokenize(source)).not.toThrow();
    }
  });
});
