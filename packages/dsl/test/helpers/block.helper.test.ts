import type { ISheetRange } from "../../src/types/range.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import { findAttachedStart, findSheetSlot, getSlotIndent, insertSheetDeclarations, insertSheetRule, removeSheetDeclaration, removeSheetRule } from "../../src/helpers/block.helper.ts";
import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";
import { tokenizeSheet } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * A sheet with a rule before a group, three rules in the group, two of them in a group of their own, and a rule after
 */
const NESTED = `top { }

@group outer {
  origin: 10 10;

  first { }

  @group inner {
    second { }
    third { }
  }

  fourth { }
}

last { }
`;

/**
 * @description
 * List where the comments of a sheet stand
 *
 * @param source - The text of the sheet
 * @returns The comments, in the order of the text
 */
function commentsOf(source: string): Array<ISheetRange> {
  return tokenizeSheet(source).tokens.filter(token => token.kind === "comment");
}

/**
 * @description
 * Say what a slot is, for a test to read
 *
 * @param source - The text of the sheet
 * @param index - The place a rule takes among the rules of the sheet
 * @returns "after" or "before", and the first line of the block the rule goes after or before
 */
function slotOf(source: string, index: number): string {
  const { outline } = parseSheet(source);
  const { after, before } = findSheetSlot(outline, outline.rules, index);
  const block = after ?? before;

  return isDefined(block) ? `${isDefined(after) ? "after" : "before"} ${source.slice(block.start, block.end).split("\n")[0]}` : "nowhere";
}

/**
 * @description
 * Take a rule out of a sheet
 *
 * @param source - The text of the sheet
 * @param name - The name of the rule
 * @returns The sheet without the rule, and the rule as it was written
 */
function remove(source: string, name: string): readonly [left: string, text: string] {
  const rule = parseSheet(source).outline.rules.find(candidate => candidate.name === name);

  invariant(isDefined(rule), `the sheet has a rule named ${name}`);

  const { change, text } = removeSheetRule(source, commentsOf(source), rule);

  return [applySheetChanges(source, [change]), text];
}

/**
 * @description
 * Write declarations into the first rule of a sheet
 *
 * @param source - The text of the sheet
 * @param added - The declarations
 * @param unit - What the sheet indents by, which is two spaces if not given
 * @returns The sheet with the declarations
 */
function declare(source: string, added: ReadonlyArray<string>, unit: string = "  "): string {
  const [rule] = parseSheet(source).outline.rules;

  invariant(isDefined(rule), "the sheet has a rule");

  return applySheetChanges(source, [insertSheetDeclarations(source, rule, added, source.includes("\r\n") ? "\r\n" : "\n", unit)]);
}

/**
 * @description
 * Take a declaration out of the first rule of a sheet
 *
 * @param source - The text of the sheet
 * @param index - The place of the declaration in the rule
 * @returns The sheet without the declaration
 */
function undeclare(source: string, index: number): string {
  const declaration = parseSheet(source).outline.rules[0]?.declarations[index];

  invariant(isDefined(declaration), `the rule has a declaration at ${index}`);

  return applySheetChanges(source, [removeSheetDeclaration(source, declaration)]);
}

describe("findSheetSlot", () => {
  it("should put a rule that comes first before the first block", () => {
    expect(slotOf(NESTED, 0)).toBe("before top { }");
    expect(slotOf("@group g {\n  a { }\n}", 0)).toBe("before @group g {");
  });

  it("should put a rule that comes last after the last block, outside every group", () => {
    expect(slotOf(NESTED, 6)).toBe("after last { }");
    expect(slotOf("@group g {\n  a { }\n}", 1)).toBe("after @group g {");
  });

  it("should put a rule between two rules outside every group after the first of them", () => {
    expect(slotOf("a { }\nb { }", 1)).toBe("after a { }");
  });

  it("should put a rule between two rules of one group into that group", () => {
    expect(slotOf(NESTED, 3)).toBe("after second { }");
  });

  it("should put a rule between a rule and the group it stands before outside that group", () => {
    expect(slotOf(NESTED, 1)).toBe("after top { }");
    expect(slotOf(NESTED, 2)).toBe("after first { }");
  });

  it("should put a rule between the last rule of a group and what follows after the group, in the deepest group that holds both", () => {
    expect(slotOf(NESTED, 4)).toBe("after @group inner {");
    expect(slotOf(NESTED, 5)).toBe("after @group outer {");
  });

  it("should put a rule nowhere in a sheet that has no rule", () => {
    expect(slotOf("", 0)).toBe("nowhere");
    expect(slotOf("$x: 1;\n@group g { }", 0)).toBe("nowhere");
  });
});

describe("findAttachedStart", () => {
  it("should be where the rule starts when no comment stands right above it", () => {
    const source = "// far\n\na { }";

    expect(findAttachedStart(source, commentsOf(source), 8)).toBe(8);
    expect(findAttachedStart("a { }", [], 0)).toBe(0);
  });

  it("should be where the comment line right above the rule starts", () => {
    const source = "x { }\n  // about a\n  a { }";

    expect(findAttachedStart(source, commentsOf(source), source.indexOf("a {"))).toBe(source.indexOf("//"));
  });

  it("should take every comment line above, as long as no blank line parts them", () => {
    const source = "// far\n\n// one\n/* two\n   lines */\n// three\na { }";

    expect(findAttachedStart(source, commentsOf(source), source.indexOf("a {"))).toBe(source.indexOf("// one"));
  });

  it("should not take a comment that follows something on its line", () => {
    const source = "x { } // about x\na { }";

    expect(findAttachedStart(source, commentsOf(source), source.indexOf("a {"))).toBe(source.indexOf("a {"));
  });

  it("should not take a comment for a rule that shares its line", () => {
    const source = "// about x\nx { } a { }";

    expect(findAttachedStart(source, commentsOf(source), source.indexOf("a {"))).toBe(source.indexOf("a {"));
  });

  it("should not take a comment that is followed by something on its last line", () => {
    const source = "/* about */ x { }\na { }";

    expect(findAttachedStart(source, commentsOf(source), source.indexOf("a {"))).toBe(source.indexOf("a {"));
  });

  it("should find the comment lines of a sheet whose lines end in a carriage return and a line feed", () => {
    const source = "x { }\r\n\r\n// about a\r\na { }";

    expect(findAttachedStart(source, commentsOf(source), source.indexOf("a {"))).toBe(source.indexOf("//"));
  });
});

describe("removeSheetRule", () => {
  it("should take the lines of the rule out", () => {
    expect(remove("a {\n  shadow: 1;\n}\nb { }\n", "a")).toEqual(["b { }\n", "a {\n  shadow: 1;\n}"]);
    expect(remove("a { }\nb { }\nc { }\n", "b")).toEqual(["a { }\nc { }\n", "b { }"]);
  });

  it("should take the comment lines right above the rule with it, and hand them over with the rule", () => {
    expect(remove("a { }\n\n// about b\n// more\nb { }\n\nc { }\n", "b")).toEqual(["a { }\n\nc { }\n", "// about b\n// more\nb { }"]);
  });

  it("should leave a comment that a blank line parts from the rule", () => {
    expect(remove("// the sheet\n\nb { }\n", "b")[0]).toBe("// the sheet\n");
  });

  it("should take one of the two blank lines the rule leaves", () => {
    expect(remove("a { }\n\nb { }\n\nc { }\n", "b")[0]).toBe("a { }\n\nc { }\n");
  });

  it("should take the blank line after a rule that comes first", () => {
    expect(remove("a { }\n\nb { }\n", "a")[0]).toBe("b { }\n");
  });

  it("should take the blank line before a rule that comes last", () => {
    expect(remove("a { }\n\nb { }\n", "b")[0]).toBe("a { }\n");
    expect(remove("a { }\n\nb { }", "b")[0]).toBe("a { }\n");
  });

  it("should leave no blank line right inside the brace of a group", () => {
    expect(remove("@group g {\n  a { }\n\n  b { }\n}\n", "a")[0]).toBe("@group g {\n  b { }\n}\n");
    expect(remove("@group g {\n  a { }\n\n  b { }\n}\n", "b")[0]).toBe("@group g {\n  a { }\n}\n");
  });

  it("should leave the only blank line there is between what stays", () => {
    expect(remove("a { }\nb { }\n\nc { }\n", "b")[0]).toBe("a { }\n\nc { }\n");
    expect(remove("a { }\n\nb { }\nc { }\n", "b")[0]).toBe("a { }\n\nc { }\n");
  });

  it("should hand the rule over from the start of its first line, so that it keeps its indentation", () => {
    expect(remove("@group g {\n  // about a\n  a {\n    shadow: 1;\n  }\n}\n", "a")).toEqual(["@group g {\n}\n", "  // about a\n  a {\n    shadow: 1;\n  }"]);
  });

  it("should take a rule that shares its line out alone, with the blanks after it", () => {
    expect(remove("a { } b { } c { }\n", "b")).toEqual(["a { } c { }\n", "b { }"]);
    expect(remove("// about\na { } b { }\n", "a")[0]).toBe("// about\nb { }\n");
    expect(remove("a { } // note\nb { }\n", "a")[0]).toBe("// note\nb { }\n");
  });

  it("should take out a rule of a sheet whose lines end in a carriage return and a line feed", () => {
    expect(remove("a { }\r\n\r\nb { }\r\n\r\nc { }\r\n", "b")[0]).toBe("a { }\r\n\r\nc { }\r\n");
    expect(remove("a { }\r\n\r\nb { }\r\n", "b")[0]).toBe("a { }\r\n");
  });

  it("should take out a rule that is not closed, up to where it was taken to end", () => {
    expect(remove("a {\n  shadow: 1;\n\nb { }\n", "a")[0]).toBe("b { }\n");
  });
});

describe("insertSheetRule", () => {
  /**
   * @description
   * Write a rule into a sheet, where it goes in the order
   *
   * @param source - The text of the sheet
   * @param index - The place it takes among the rules of the sheet
   * @param ending - What ends a line in the sheet, which is a line feed if not given
   * @returns The sheet with the rule, which is named new and is empty
   */
  function insert(source: string, index: number, ending: string = "\n"): string {
    const { outline } = parseSheet(source);
    const slot = findSheetSlot(outline, outline.rules, index);
    const indent = getSlotIndent(source, slot);

    return applySheetChanges(source, [insertSheetRule(source, commentsOf(source), slot, `${indent}new {${ending}${indent}}`, ending)]);
  }

  it("should write a rule after the one before it, after a blank line", () => {
    expect(insert("a { }\nb { }\n", 1)).toBe("a { }\n\nnew {\n}\nb { }\n");
    expect(insert("a { }\n\nb { }\n", 1)).toBe("a { }\n\nnew {\n}\n\nb { }\n");
    expect(insert("a { }\n", 1)).toBe("a { }\n\nnew {\n}\n");
    expect(insert("a { }", 1)).toBe("a { }\n\nnew {\n}");
  });

  it("should write a rule after the comment that ends the line of the one before it", () => {
    expect(insert("a { } // about a\nb { }\n", 1)).toBe("a { } // about a\n\nnew {\n}\nb { }\n");
    expect(insert("a { } /* about a */\n", 1)).toBe("a { } /* about a */\n\nnew {\n}\n");
  });

  it("should write a rule on lines of its own though the one before it shares its line", () => {
    expect(insert("a { } b { }\n", 1)).toBe("a { }\n\nnew {\n}\n b { }\n");
  });

  it("should write a rule that comes first before the first block and the comment lines right above it", () => {
    expect(insert("a { }\n", 0)).toBe("new {\n}\n\na { }\n");
    expect(insert("// the first\na { }\n", 0)).toBe("new {\n}\n\n// the first\na { }\n");
    expect(insert("$x: 1;\n\n@group g {\n  a { }\n}\n", 0)).toBe("$x: 1;\n\nnew {\n}\n\n@group g {\n  a { }\n}\n");
  });

  it("should write a rule that comes first on a line of its own though the first block shares its line", () => {
    expect(insert("$x: 1; a { }\n", 0)).toBe("$x: 1; new {\n}\na { }\n");
  });

  it("should write a rule into a group with the indentation of the rule before it", () => {
    expect(insert(NESTED, 3)).toContain("    second { }\n\n    new {\n    }\n    third { }\n");
    expect(insert("@group g {\n\ta { }\n\tb { }\n}\n", 1)).toBe("@group g {\n\ta { }\n\n\tnew {\n\t}\n\tb { }\n}\n");
  });

  it("should write a rule after a group with the indentation of the group", () => {
    expect(insert(NESTED, 4)).toContain("    third { }\n  }\n\n  new {\n  }\n\n  fourth { }\n");
  });

  it("should write a rule at the end of a sheet that has no rule", () => {
    expect(insert("", 0)).toBe("new {\n}\n");
    expect(insert("$x: 1;\n", 0)).toBe("$x: 1;\n\nnew {\n}\n");
    expect(insert("$x: 1;", 0)).toBe("$x: 1;\n\nnew {\n}\n");
    expect(insert("\n\n", 0)).toBe("\n\nnew {\n}\n");
  });

  it("should end its lines as the sheet does", () => {
    expect(insert("a { }\r\nb { }\r\n", 1, "\r\n")).toBe("a { }\r\n\r\nnew {\r\n}\r\nb { }\r\n");
    expect(insert("$x: 1;", 0, "\r\n")).toBe("$x: 1;\r\n\r\nnew {\r\n}\r\n");
  });
});

describe("getSlotIndent", () => {
  it("should be what the line of the block is indented by", () => {
    const source = "a { }\n    b { }";

    expect(getSlotIndent(source, { after: { start: 10, end: 15 }, before: null })).toBe("    ");
    expect(getSlotIndent(source, { after: null, before: { start: 0, end: 5 } })).toBe("");
  });

  it("should be nothing for a sheet that has no block", () => {
    expect(getSlotIndent("  $x: 1;", { after: null, before: null })).toBe("");
  });
});

describe("insertSheetDeclarations", () => {
  it("should write a declaration after the last one of the rule, on a line of its own with its indentation", () => {
    expect(declare("a {\n    text: \"x\";\n    shadow: 1;\n}\n", ["outline: 1;"])).toBe("a {\n    text: \"x\";\n    shadow: 1;\n    outline: 1;\n}\n");
    expect(declare("a {\n\ttext: \"x\";\n}\n", ["outline: 1;", "font: 2;"])).toBe("a {\n\ttext: \"x\";\n\toutline: 1;\n\tfont: 2;\n}\n");
  });

  it("should write it after a comment that ends the line of the last declaration", () => {
    expect(declare("a {\n  shadow: 1; // one\n}\n", ["outline: 1;"])).toBe("a {\n  shadow: 1; // one\n  outline: 1;\n}\n");
  });

  it("should write it after a declaration that has no semicolon, which still needs none", () => {
    expect(declare("a {\n  shadow: 1\n}\n", ["outline: 1;"])).toBe("a {\n  shadow: 1\n  outline: 1;\n}\n");
  });

  it("should write it on the line of a rule that stands on one line", () => {
    expect(declare("debt { text: \"Debt\"; }\n", ["color: #EF476FFF;"])).toBe("debt { text: \"Debt\"; color: #EF476FFF; }\n");
    expect(declare("debt { text: \"Debt\"; }", ["shadow: 1;", "outline: 1;"])).toBe("debt { text: \"Debt\"; shadow: 1; outline: 1; }");
  });

  it("should give the last declaration of such a rule the semicolon it lacks", () => {
    expect(declare("debt { text: \"Debt\" }\n", ["outline: 1;"])).toBe("debt { text: \"Debt\"; outline: 1; }\n");
    expect(declare("debt { text: \"Debt\"}\n", ["outline: 1;"])).toBe("debt { text: \"Debt\"; outline: 1;}\n");
  });

  it("should write it on a line of its own when the brace closes on a later line than the last declaration", () => {
    expect(declare("a { shadow: 1;\n}\n", ["outline: 1;"])).toBe("a { shadow: 1;\n  outline: 1;\n}\n");
    expect(declare("  a { shadow: 1;\n  }\n", ["outline: 1;"], "\t")).toBe("  a { shadow: 1;\n  \toutline: 1;\n  }\n");
  });

  it("should write it between the braces of an empty rule on one line", () => {
    expect(declare("a { }\n", ["outline: 1;"])).toBe("a { outline: 1; }\n");
    expect(declare("a {}\n", ["outline: 1;", "font: 2;"])).toBe("a { outline: 1; font: 2; }\n");
    expect(declare("a { /* nothing yet */ }\n", ["outline: 1;"])).toBe("a { /* nothing yet */ outline: 1; }\n");
  });

  it("should write it on lines of its own in an empty rule on two lines, indented one step from the rule", () => {
    expect(declare("a {\n}\n", ["outline: 1;", "font: 2;"])).toBe("a {\n  outline: 1;\n  font: 2;\n}\n");
    expect(declare("@group g {\n    a {\n    }\n}\n", ["outline: 1;"], "    ")).toBe("@group g {\n    a {\n        outline: 1;\n    }\n}\n");
    expect(declare("a {\n\n}\n", ["outline: 1;"])).toBe("a {\n\n  outline: 1;\n}\n");
  });

  it("should write it before a brace that does not start its line", () => {
    expect(declare("a {\n  /* soon */ }\n", ["outline: 1;"])).toBe("a {\n  /* soon */ outline: 1; }\n");
  });

  it("should write it after the brace of a rule that is not closed and declares nothing", () => {
    expect(declare("a {", ["outline: 1;"])).toBe("a {\n  outline: 1;");
    expect(declare("a {\n\nb { }\n", ["outline: 1;"])).toBe("a {\n  outline: 1;\n\nb { }\n");
  });

  it("should write it after the last declaration of a rule that is not closed", () => {
    expect(declare("a {\n  shadow: 1;\n\nb { }\n", ["outline: 1;"])).toBe("a {\n  shadow: 1;\n  outline: 1;\n\nb { }\n");
    expect(declare("a { shadow: 1;", ["outline: 1;"])).toBe("a { shadow: 1;\n  outline: 1;");
  });

  it("should write it right behind the last declaration when something else follows that one on its line", () => {
    expect(declare("a { shadow: 1; b { }\n", ["outline: 1;"])).toBe("a { shadow: 1; outline: 1; b { }\n");
    expect(declare("a {\n  shadow: 1; junk\n}\n", ["outline: 1;"])).toBe("a {\n  shadow: 1; outline: 1; junk\n}\n");
    expect(declare("a {\n  shadow: 1 /* goes\n  on */\n}\n", ["outline: 1;"])).toBe("a {\n  shadow: 1; outline: 1; /* goes\n  on */\n}\n");
  });

  it("should end a line that could not be read with a semicolon, in a rule that declares nothing and closes on that line", () => {
    expect(declare("a { text \"x\" }\n", ["outline: 1;"])).toBe("a { text \"x\"; outline: 1; }\n");
    expect(declare("a {junk}\n", ["outline: 1;", "font: 2;"])).toBe("a {junk; outline: 1; font: 2; }\n");
    expect(declare("a {\n  junk /* soon */ }\n", ["outline: 1;"])).toBe("a {\n  junk /* soon */; outline: 1; }\n");
  });

  it("should leave a comment that ends the line of the brace where it is, in a rule that is not closed and declares nothing", () => {
    expect(declare("a { // soon\n\nb { }\n", ["outline: 1;"])).toBe("a { // soon\n  outline: 1;\n\nb { }\n");
    expect(declare("a { /* soon */", ["outline: 1;"])).toBe("a { /* soon */\n  outline: 1;");
    expect(declare("a { b { }\n", ["outline: 1;"])).toBe("a {\n  outline: 1; b { }\n");
  });

  it("should write what is read as a declaration of the rule, whatever the rule holds", () => {
    const sources = ["a { shadow: 1; b { }\n", "a {\n  shadow: 1; junk\n}\n", "a {\n  shadow: 1 /* goes\n  on */\n}\n", "a { text \"x\" }\n", "a {junk}\n", "a {\n  junk /* soon */ }\n", "a { // soon\n\nb { }\n", "a { b { }\n", "a { text \"x }\n", "a { 'x }\n", "a { /* open }\n"];

    for (const source of sources) {
      expect(parseSheet(declare(source, ["outline: 1;"])).document.textdraws[0], source).toMatchObject({ name: "a", outline: 1 });
      expect(parseSheet(declare(source, ["outline: 1;"])).document.textdraws, source).toHaveLength(parseSheet(source).document.textdraws.length);
    }
  });

  it("should end its lines as the sheet does", () => {
    expect(declare("a {\r\n  shadow: 1;\r\n}\r\n", ["outline: 1;"])).toBe("a {\r\n  shadow: 1;\r\n  outline: 1;\r\n}\r\n");
    expect(declare("a {\r\n}\r\n", ["outline: 1;"])).toBe("a {\r\n  outline: 1;\r\n}\r\n");
  });
});

describe("removeSheetDeclaration", () => {
  it("should take the line of a declaration that stands on a line of its own", () => {
    expect(undeclare("a {\n  shadow: 1;\n  outline: 1;\n}\n", 1)).toBe("a {\n  shadow: 1;\n}\n");
    expect(undeclare("a {\n  shadow: 1;\n  outline: 1;\n}\n", 0)).toBe("a {\n  outline: 1;\n}\n");
    expect(undeclare("a {\r\n  shadow: 1;\r\n}\r\n", 0)).toBe("a {\r\n}\r\n");
  });

  it("should take a declaration that shares its line with the blanks behind it, so that what follows takes its place", () => {
    expect(undeclare("debt { text: \"Debt\"; outline: 1; }\n", 1)).toBe("debt { text: \"Debt\"; }\n");
    expect(undeclare("a { shadow: 1; outline: 1; font: 2; }", 1)).toBe("a { shadow: 1; font: 2; }");
    expect(undeclare("a { shadow: 1; outline: 1; }", 0)).toBe("a { outline: 1; }");
    expect(undeclare("a { shadow: 1; }", 0)).toBe("a { }");
  });

  it("should take a declaration that ends its line with the blanks in front of it", () => {
    expect(undeclare("a { shadow: 1; outline: 1;  \n}", 1)).toBe("a { shadow: 1;\n}");
    expect(undeclare("a {\n  shadow: 1; outline: 1;\n}", 1)).toBe("a {\n  shadow: 1;\n}");
  });

  it("should leave a comment that follows the declaration on its line", () => {
    expect(undeclare("a {\n  shadow: 1; // one\n}\n", 0)).toBe("a {\n  // one\n}\n");
  });

  it("should take the line end in front of a declaration on the last line of a text that ends with none", () => {
    expect(undeclare("a { shadow: 1\n  outline: 1;", 1)).toBe("a { shadow: 1");
    expect(undeclare("a {\r\n  outline: 1;", 0)).toBe("a {");
    expect(undeclare("a {\r  outline: 1;  ", 0)).toBe("a {");
  });
});
