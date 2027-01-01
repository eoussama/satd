import type { ISheetDeclarationStatement, ISheetGroupStatement, ISheetRuleStatement, ISheetStatements, TSheetStatement } from "../../src/types/statement.type.ts";

import { describe, expect, it } from "vitest";

import { readSheetStatements } from "../../src/helpers/statement.helper.ts";
import { tokenizeSheet } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Any statement of a sheet, in a block or outside one
 */
type TAnyStatement = TSheetStatement | ISheetDeclarationStatement;

/**
 * @description
 * Take a sheet apart into its statements
 *
 * @param source - The text of the sheet
 * @returns Its statements and what is wrong with them
 */
function read(source: string): ISheetStatements {
  return readSheetStatements(source, tokenizeSheet(source).tokens);
}

/**
 * @description
 * Write a statement in one line, for a test to read: a rule as its name and its declarations in braces,
 * a group as its name and its members, and anything else as its values by kind
 *
 * @param source - The text of the sheet
 * @param statement - The statement
 * @returns The statement in short
 */
function outline(source: string, statement: TAnyStatement): string {
  if (statement.kind === "rule") {
    return `${JSON.stringify(statement.name)}${statement.closed ? "" : "!"} { ${statement.declarations.map(member => outline(source, member)).join(" ")} }`;
  }

  if (statement.kind === "group") {
    return `@group ${JSON.stringify(statement.name)}${statement.closed ? "" : "!"} [ ${statement.statements.map(member => outline(source, member)).join(" ")} ]`;
  }

  if (statement.kind === "palette") {
    return `@palette ${JSON.stringify(statement.name)}${statement.closed ? "" : "!"} [ ${statement.definitions.map(member => outline(source, member)).join(" ")} ]`;
  }

  if (statement.kind === "settings") {
    return `@settings${statement.closed ? "" : "!"} [ ${statement.definitions.map(member => outline(source, member)).join(" ")} ]`;
  }

  const values = statement.values.map(value => `${value.kind}<${source.slice(value.start, value.end)}>`).join(" ");
  const broken = statement.kind === "declaration" && statement.broken ? "!" : "";

  return `${source.slice(statement.word.start, statement.word.end)}${broken}: ${values};`;
}

/**
 * @description
 * Write the statements of a sheet in short
 *
 * @param source - The text of the sheet
 * @returns Each statement that stands outside every block, in short
 */
function outlines(source: string): Array<string> {
  return read(source).statements.map(statement => outline(source, statement));
}

/**
 * @description
 * Write the problems of the statements of a sheet as their codes and what they lie on
 *
 * @param source - The text of the sheet
 * @returns Each problem as its code, a colon and the characters it lies on
 */
function problems(source: string): Array<string> {
  return read(source).problems.map(problem => `${problem.code}:${source.slice(problem.offset, problem.offset + problem.length)}`);
}

describe("the palettes of a sheet", () => {
  it("should be read with what they define, comments and blanks aside", () => {
    expect(outlines("@palette \"Los Santos\" {\n  $gold: #F2C14E; // the title\n\n  $ink: red\n}")).toEqual(["@palette \"Los Santos\" [ $gold: color<#F2C14E>; $ink: word<red>; ]"]);
    expect(outlines("@palette Shop\n{ $a: #fff; $b: #000 }")).toEqual(["@palette \"Shop\" [ $a: color<#fff>; $b: color<#000>; ]"]);
    expect(outlines("@palette \"\" { }")).toEqual(["@palette \"\" [  ]"]);
    expect(problems("@palette \"Los Santos\" {\n  $gold: #F2C14E; // the title\n\n  $ink: red\n}")).toEqual([]);
  });

  it("should end before the first line that is none of a palette, a comment or a blank where no brace closes one", () => {
    const source = "@palette a {\n  $x: red;\n\n  // more\n  $y: blue;\n\ntitle { }\n$z: 1;";

    expect(outlines(source)).toEqual(["@palette \"a\"! [ $x: word<red>; $y: word<blue>; ]", "\"title\" {  }", "$z: number<1>;"]);
    expect(problems(source)).toEqual(["unclosed-block:{"]);
    expect(read(source).problems[0]?.message).toBe("The palette \"a\" is not closed. It was taken to end before \"title\", on line 7.");
    expect(outlines("@palette a {\n  $x: red;\n@name \"n\";\n$z: 1;")).toEqual(["@palette \"a\"! [ $x: word<red>; ]", "@name: text<\"n\">;", "$z: number<1>;"]);
    expect(read("@palette a {\n  $x: red;\n@name \"n\";").problems[0]?.message).toBe("The palette \"a\" is not closed. It was taken to end before line 3.");
    expect(outlines("@palette a {\n  $x: red;")).toEqual(["@palette \"a\"! [ $x: word<red>; ]"]);
    expect(read("@palette a {\n  $x: red;").problems[0]?.message).toBe("The palette \"a\" is not closed. It runs to the end of the text.");
    expect(outlines("@palette a {\n@palette b { $x: red; }")).toEqual(["@palette \"a\"! [  ]", "@palette \"b\" [ $x: word<red>; ]"]);
  });

  it("should skip a line of a closed one that defines no color, and go on", () => {
    const source = "@palette a {\n  $x: red;\n  color: red;\n  $y\n  title\n  @name \"n\";\n  $z: blue;\n}";

    expect(outlines(source)).toEqual(["@palette \"a\" [ $x: word<red>; $z: word<blue>; ]"]);
    expect(problems(source)).toEqual(["invalid-statement:color: red;", "expected-colon:$y", "invalid-statement:title", "invalid-statement:@name \"n\";"]);
    expect(read(source).problems[0]?.message).toBe("Nothing stands in a palette but its colors, each as $name: #RRGGBB; on a line. This line was skipped.");
  });

  it("should be left out in a group, whose rules are read on", () => {
    const source = "@group g {\n  @palette a { $x: red; }\n  b { }\n}";

    expect(outlines(source)).toEqual(["@group \"g\" [ \"b\" {  } ]"]);
    expect(problems(source)).toEqual(["misplaced-statement:@palette"]);
  });

  it("should close a rule that is open, as any other block does, and a group whose brace is missing where they start as far left", () => {
    expect(outlines("b { shadow: 1;\n@palette a { $x: red; }")).toEqual(["\"b\"! { shadow: number<1>; }", "@palette \"a\" [ $x: word<red>; ]"]);
    expect(outlines("@group g {\n  b { }\n@palette a { $x: red; }\nc { }")).toEqual(["@group \"g\"! [ \"b\" {  } ]", "@palette \"a\" [ $x: word<red>; ]", "\"c\" {  }"]);
  });

  it("should tell one with no name, with a name of several words and with no block", () => {
    expect(problems("@palette { $x: red; }")).toEqual(["invalid-name:@palette"]);
    expect(problems("@palette Los Santos { $x: red; }")).toEqual(["invalid-name:Los Santos"]);
    expect(outlines("@palette Los Santos { $x: red; }")).toEqual(["@palette null [ $x: word<red>; ]"]);
    expect(problems("@palette a\nb { }")).toEqual(["expected-block:@palette a"]);
    expect(problems("@pallete a { }")).toEqual(["unknown-at-rule:@pallete"]);
    expect(read("@pallete a { }").problems[0]?.message).toBe("There is no @pallete. Did you mean @palette? Its block was read as a group.");
  });
});

describe("readSheetStatements", () => {
  it("should read nothing from an empty sheet", () => {
    expect(read("")).toEqual({ statements: [], problems: [] });
    expect(read("// only a comment\n/* and another */")).toEqual({ statements: [], problems: [] });
  });

  describe("rules", () => {
    it("should read a rule with its declarations", () => {
      expect(outlines("welcome {\n  text: \"Hi\";\n  position: 320 200;\n}")).toEqual(["\"welcome\" { text: text<\"Hi\">; position: number<320> number<200>; }"]);
      expect(problems("welcome {\n  text: \"Hi\";\n  position: 320 200;\n}")).toEqual([]);
    });

    it("should tell where a rule, its name and its brace stand", () => {
      const [rule] = read("  title {\n  }\n").statements;

      expect(rule).toMatchObject({ kind: "rule", name: "title", start: 2, end: 13, head: { start: 2, end: 7 }, closed: true });
      expect((rule as ISheetRuleStatement).open.start).toBe(8);
    });

    it("should read rules in the order they are written", () => {
      expect(outlines("a { }\nb { }\nc { }")).toEqual(["\"a\" {  }", "\"b\" {  }", "\"c\" {  }"]);
    });

    it("should name a rule by a text when its name is no word", () => {
      expect(outlines("\"my row\" { }\n\"\" { }\n\"say \\\"hi\\\"\" { }")).toEqual(["\"my row\" {  }", "\"\" {  }", "\"say \\\"hi\\\"\" {  }"]);
      expect(problems("\"my row\" { }")).toEqual([]);
    });

    it("should take any word for a name before a brace, a keyword or a property too", () => {
      expect(outlines("true { }\nposition { }\nred { }")).toEqual(["\"true\" {  }", "\"position\" {  }", "\"red\" {  }"]);
    });

    it("should read a rule that is written on one line", () => {
      expect(outlines("resume { text: \"Resume\"; }")).toEqual(["\"resume\" { text: text<\"Resume\">; }"]);
    });

    it("should let the brace stand first on a line after the name", () => {
      expect(outlines("title\n{\n  shadow: 1;\n}")).toEqual(["\"title\" { shadow: number<1>; }"]);
      expect(outlines("title // the heading\n\n  {\n}")).toEqual(["\"title\" {  }"]);
      expect(problems("title\n{\n}")).toEqual([]);
    });

    it("should make a rule of two blocks with one name twice", () => {
      expect(outlines("row { }\nrow { }")).toEqual(["\"row\" {  }", "\"row\" {  }"]);
    });
  });

  describe("declarations", () => {
    it("should end a declaration at a semicolon, at the end of its line and before a closing brace", () => {
      expect(outlines("a { outline: 1; shadow: 0\n  font: 2 }")).toEqual(["\"a\" { outline: number<1>; shadow: number<0>; font: number<2>; }"]);
      expect(problems("a { outline: 1; shadow: 0\n  font: 2 }")).toEqual([]);
    });

    it("should tell where a declaration stands, with its semicolon when it has one", () => {
      const [rule] = read("a {\n  outline: 1;\n  shadow: 0\n}").statements;
      const [first, second] = (rule as ISheetRuleStatement).declarations;

      expect([first?.start, first?.end]).toEqual([6, 17]);
      expect([second?.start, second?.end]).toEqual([20, 29]);
    });

    it("should read a comma between two values as a blank", () => {
      expect(outlines("a { position: 320, 200; preview-rotation: 1,2 , 3; }")).toEqual(["\"a\" { position: number<320> number<200>; preview-rotation: number<1> number<2> number<3>; }"]);
      expect(problems("a { position: 320, 200; }")).toEqual([]);
    });

    it("should tell a comma that stands between no two values", () => {
      expect(problems("a { position: , 1 2; }")).toEqual(["expected-value:,"]);
      expect(problems("a { position: 1,, 2; }")).toEqual(["expected-value:,"]);
      expect(problems("a { position: 1 2,; }")).toEqual(["expected-value:,"]);
      expect(outlines("a { position: 1,, 2,; }")).toEqual(["\"a\" { position: number<1> number<2>; }"]);
    });

    it("should tell a declaration with no value", () => {
      expect(problems("a { text: ; }")).toEqual(["expected-value::"]);
      expect(problems("a {\n  text:\n}")).toEqual(["expected-value::"]);
      expect(read("a { text: ; }").problems[0]?.message).toBe("A value is missing after :.");
    });

    it("should read every kind of value", () => {
      expect(outlines("a { p: 1 #fff \"t\" red $x ($x + 1) -2 +3 -$x -(1) 12px 'q'; }")).toEqual([
        "\"a\" { p: number<1> color<#fff> text<\"t\"> word<red> variable<$x> arithmetic<($x + 1)> number<-2> number<+3> arithmetic<-$x> arithmetic<-(1)> invalid<12px> invalid<'q'>; }",
      ]);
    });

    it("should read a second declaration that starts on the same line, and tell of the missing semicolon", () => {
      const source = "quit { text: \"Quit\" alignment: center; }";

      expect(outlines(source)).toEqual(["\"quit\" { text: text<\"Quit\">; alignment: word<center>; }"]);
      expect(problems(source)).toEqual(["missing-semicolon:alignment"]);
      expect(read(source).problems[0]?.message).toBe("A ; is missing before \"alignment\".");
    });

    it("should never let a declaration reach the next line", () => {
      expect(outlines("a {\n  position: 320\n  200;\n  text: (1 +\n  2);\n}")).toEqual(["\"a\" { position: number<320>; text: invalid<(1 +>; }"]);
    });

    it("should tell a property with no colon, and skip its line", () => {
      const source = "a {\n  shadow 1;\n  outline: 1;\n}";

      expect(outlines(source)).toEqual(["\"a\" { outline: number<1>; }"]);
      expect(problems(source)).toEqual(["expected-colon:shadow 1;"]);
    });

    it("should tell a line in a block that starts nothing, and skip it", () => {
      const source = "a {\n  12 34;\n  \"text\" 5\n  outline: 1;\n}";

      expect(outlines(source)).toEqual(["\"a\" { outline: number<1>; }"]);
      expect(problems(source)).toEqual(["invalid-statement:12 34;", "invalid-statement:\"text\" 5"]);
    });

    it("should skip no more than up to a closing brace on the line", () => {
      expect(outlines("a { shadow 1 }\nb { }")).toEqual(["\"a\" {  }", "\"b\" {  }"]);
    });
  });

  describe("signs and separators", () => {
    it("should give a sign to the number, the variable or the parenthesis it touches", () => {
      expect(outlines("a { p: 8 -4; q: -4 8; r: 1, -2; s:-5; }")).toEqual(["\"a\" { p: number<8> number<-4>; q: number<-4> number<8>; r: number<1> number<-2>; s: number<-5>; }"]);
      expect(problems("a { p: 8 -4; q: -4 8; r: 1, -2; s:-5; }")).toEqual([]);
    });

    it("should tell an operator that stands outside parentheses, and mark its declaration", () => {
      for (const values of ["8 - 4", "8-4", "8 + 4 2", "8 * 2", "8 / 2", "8 -", "- 8", "-red", "+\"a\""]) {
        const source = `a { p: ${values}; }`;
        const [rule] = read(source).statements;

        expect((rule as ISheetRuleStatement).declarations[0]?.broken, values).toBe(true);
        expect(read(source).problems.map(problem => problem.code), values).toEqual(["arithmetic-outside-parentheses"]);
      }
    });

    it("should say how arithmetic is written", () => {
      expect(read("a { p: 8 - 4; }").problems[0]?.message).toBe("Arithmetic is written in parentheses, as in (8 - 4). Outside them, a sign touches the number it belongs to and nothing before it.");
    });

    it("should warn of two values that touch, and read both", () => {
      expect(outlines("a { p: 8(4); }")).toEqual(["\"a\" { p: number<8> arithmetic<(4)>; }"]);
      expect(problems("a { p: 8(4); }")).toEqual(["missing-separator:("]);
      expect(problems("a { p: \"a\"\"b\"; }")).toEqual(["missing-separator:\"b\""]);
      expect(problems("a { p: (1)(2); }")).toEqual(["missing-separator:("]);
    });

    it("should tell a function, which a sheet has none of", () => {
      const source = "a { color: rgb(255, 0, 0); p: calc(1 + 2) 3; }";

      expect(outlines(source)).toEqual(["\"a\" { color: invalid<rgb(255, 0, 0)>; p: invalid<calc(1 + 2)> number<3>; }"]);
      expect(problems(source)).toEqual(["unknown-function:rgb(255, 0, 0)", "unknown-function:calc(1 + 2)"]);
    });

    it("should not take a word and parentheses with a blank between them for a function", () => {
      expect(outlines("a { p: red (1); }")).toEqual(["\"a\" { p: word<red> arithmetic<(1)>; }"]);
    });

    it("should tell a parenthesis that is not closed on its line, and one that closes nothing", () => {
      expect(outlines("a { p: 1 (2 + 3\n}")).toEqual(["\"a\" { p: number<1> invalid<(2 + 3>; }"]);
      expect(problems("a { p: 1 (2 + 3\n}")).toEqual(["invalid-expression:("]);
      expect(problems("a { p: 1) 2; }")).toEqual(["invalid-expression:)"]);
      expect((read("a { p: 1) 2; }").statements[0] as ISheetRuleStatement).declarations[0]?.broken).toBe(true);
    });

    it("should tell a colon that stands where a value should", () => {
      expect(problems("a { p: 1 : 2; }")).toEqual(["expected-value::"]);
    });

    it("should tell an at-word that stands where a value should", () => {
      expect(outlines("a { p: @x; }")).toEqual(["\"a\" { p: invalid<@x>; }"]);
      expect(problems("a { p: @x; }")).toEqual(["invalid-value:@x"]);
    });

    it("should read parentheses 32 deep, and tell of deeper ones", () => {
      const deep = (depth: number) => `a { p: ${"(".repeat(depth)}1${")".repeat(depth)}; }`;

      expect(problems(deep(32))).toEqual([]);
      expect(outlines(deep(33))[0]).toContain("invalid<");
      expect(read(deep(33)).problems.map(problem => [problem.code, problem.message])).toEqual([["too-deep", "Parentheses go 32 deep at most."]]);
    });

    it("should not fail on parentheses 50,000 deep", () => {
      expect(read(`a { p: ${"(".repeat(50000)}1${")".repeat(50000)}; }`).problems.map(problem => problem.code)).toEqual(["too-deep"]);
    });
  });

  describe("definitions and the name of the document", () => {
    it("should read a definition outside every block", () => {
      expect(outlines("$gold: #F2C14E;\n$pad: (4 + 4)")).toEqual(["$gold: color<#F2C14E>;", "$pad: arithmetic<(4 + 4)>;"]);
    });

    it("should read the name of the document", () => {
      expect(outlines("@name \"Bank\";")).toEqual(["@name: text<\"Bank\">;"]);
      expect(read("@name \"Bank\";").statements[0]).toMatchObject({ kind: "name", start: 0, end: 13 });
    });

    it("should tell a name of the document with no text", () => {
      expect(problems("@name;")).toEqual(["expected-value:@name"]);
      expect(read("@name").problems[0]?.message).toBe("A value is missing after @name.");
    });

    it("should tell a definition and a name of the document that stand in a block, and skip them", () => {
      const source = "a {\n  $x: 1;\n  @name \"n\";\n  shadow: 1;\n}";

      expect(outlines(source)).toEqual(["\"a\" { shadow: number<1>; }"]);
      expect(problems(source)).toEqual(["misplaced-statement:$x: 1;", "misplaced-statement:@name \"n\";"]);
      expect(read(source).problems[0]?.message).toBe("$x stands outside every block, and this is in one. Its line was skipped.");
    });

    it("should tell a declaration that stands outside every block, and skip it", () => {
      expect(outlines("shadow: 1;\na { }")).toEqual(["\"a\" {  }"]);
      expect(problems("shadow: 1;\na { }")).toEqual(["misplaced-statement:shadow: 1;"]);
      expect(read("shadow: 1;").problems[0]?.message).toBe("A declaration stands in a rule or in a group, and this is outside every block. Its line was skipped.");
    });

    it("should tell a variable with no colon", () => {
      expect(problems("$x 1;")).toEqual(["expected-colon:$x 1;"]);
    });

    it("should tell a line outside every block that starts nothing, and leave the rule below it alone", () => {
      expect(outlines("men\ntitle { }")).toEqual(["\"title\" {  }"]);
      expect(problems("men\ntitle { }")).toEqual(["invalid-statement:men"]);
      expect(problems("12 34\n: x\n( )")).toEqual(["invalid-statement:12 34", "invalid-statement:: x", "invalid-statement:( )"]);
    });

    it("should tell a name that stands alone what makes a TextDraw of it, as while it is typed", () => {
      const advice = (name: string): string => `This is only a name. For a TextDraw of that name write ${name} { }, with its properties between the braces.`;

      expect(read("title").problems.map(problem => problem.message)).toEqual([advice("title")]);
      expect(read("my title\nback { }").problems.map(problem => problem.message)).toEqual([advice("\"my title\"")]);
      expect(read("\"my title\"").problems.map(problem => problem.message)).toEqual([advice("\"my title\"")]);
      expect(read("title 12").problems.map(problem => problem.message)).toEqual(["This line starts nothing a sheet has, and was skipped."]);
    });

    it("should tell the same of a name in a group, and what is missing after a property there", () => {
      expect(read("@group a {\n  title\n}").problems.map(problem => problem.message)).toEqual(["This is only a name. For a TextDraw of that name write title { }, with its properties between the braces."]);
      expect(read("@group a {\n  shadow\n}").problems.map(problem => problem.message)).toEqual(["A colon is missing after shadow. Its line was skipped."]);
      expect(read("@group a {\n  title 1;\n}").problems.map(problem => problem.message)).toEqual(["A colon is missing after title. Its line was skipped."]);
    });

    it("should tell a custom property of CSS what a named value is written as", () => {
      expect(read("--gold: #fff;").problems.map(problem => [problem.code, problem.message])).toEqual([
        ["invalid-statement", "This line starts nothing a sheet has, and was skipped. A named value is written $name: value; outside every block."],
      ]);
    });

    it("should skip a stray semicolon without a word", () => {
      expect(read(";;\na { ; }\n;")).toMatchObject({ problems: [] });
    });
  });

  describe("groups", () => {
    it("should read a group with its declarations, its rules and its groups", () => {
      const source = "@group panel {\n  origin: 200 140;\n  back { }\n  @group body {\n    shadow: 1;\n    a { }\n  }\n}";

      expect(outlines(source)).toEqual(["@group \"panel\" [ origin: number<200> number<140>; \"back\" {  } @group \"body\" [ shadow: number<1>; \"a\" {  } ] ]"]);
      expect(problems(source)).toEqual([]);
    });

    it("should read a group with no name, and one named by a text", () => {
      expect(outlines("@group { a { } }\n@group \"my group\" { }")).toEqual(["@group null [ \"a\" {  } ]", "@group \"my group\" [  ]"]);
    });

    it("should tell where a group, its head and its brace stand", () => {
      const [group] = read("@group panel {\n}").statements;

      expect(group).toMatchObject({ kind: "group", name: "panel", start: 0, end: 16, head: { start: 0, end: 12 }, closed: true });
      expect((group as ISheetGroupStatement).open.start).toBe(13);
    });

    it("should let the brace of a group stand first on a line after it", () => {
      expect(outlines("@group panel\n{\n  a { }\n}")).toEqual(["@group \"panel\" [ \"a\" {  } ]"]);
      expect(outlines("@group\n{\n}")).toEqual(["@group null [  ]"]);
    });

    it("should not take the rule below a group that has no brace yet for its block", () => {
      const source = "@group\ntitle {\n  shadow: 1;\n}";

      expect(outlines(source)).toEqual(["\"title\" { shadow: number<1>; }"]);
      expect(problems(source)).toEqual(["expected-block:@group"]);
      expect(outlines("@group panel\ntitle { }")).toEqual(["\"title\" {  }"]);
    });

    it("should tell a group that is named by more than one name", () => {
      expect(outlines("@group my panel { a { } }")).toEqual(["@group null [ \"a\" {  } ]"]);
      expect(problems("@group my panel { a { } }")).toEqual(["invalid-name:my panel"]);
      expect(problems("@group 12 { }")).toEqual(["invalid-name:12"]);
    });

    it("should read the block of an at-word that is none a sheet has as a group, so that its rules stay", () => {
      const source = "@gruop menu {\n  origin: 5 5;\n  a { }\n}";

      expect(outlines(source)).toEqual(["@group \"menu\" [ origin: number<5> number<5>; \"a\" {  } ]"]);
      expect(read(source).problems.map(problem => [problem.code, problem.message])).toEqual([["unknown-at-rule", "There is no @gruop. Did you mean @group? Its block was read as a group."]]);
    });

    it("should read the block of the at-word that names the document as a group, and say that it takes none", () => {
      const source = "@name \"Bank\" {\n  a { }\n}";

      expect(outlines(source)).toEqual(["@group \"Bank\" [ \"a\" {  } ]"]);
      expect(read(source).problems.map(problem => [problem.code, problem.offset, problem.length, problem.message])).toEqual([
        ["unknown-at-rule", 0, 5, "@name names the document, and takes a text and no block. Its block was read as a group."],
      ]);
    });

    it("should skip the line of an at-word that is none a sheet has and has no block", () => {
      expect(outlines("@import \"other.tds\";\na { }")).toEqual(["\"a\" {  }"]);
      expect(read("@import \"other.tds\";").problems.map(problem => [problem.code, problem.offset, problem.length, problem.message])).toEqual([
        ["unknown-at-rule", 0, 20, "There is no @import. A sheet does not read other files: one text is one document. Its line was skipped."],
      ]);
    });

    it("should let groups stand 32 deep, and tell of a deeper one, which gives its rules nothing", () => {
      const nest = (depth: number) => `${"@group { origin: 1 1; ".repeat(depth)}a { }${" }".repeat(depth)}`;
      const depthOf = (statements: ReadonlyArray<TAnyStatement>): number => Math.max(0, ...statements.map(statement => statement.kind === "group" ? 1 + depthOf(statement.statements) : 0));

      expect(read(nest(32)).problems).toEqual([]);
      expect(depthOf(read(nest(32)).statements)).toBe(32);
      expect(read(nest(33)).problems.map(problem => [problem.code, problem.message])).toEqual([["too-deep", "Groups go 32 deep at most. This one gives its rules nothing."]]);
      expect(depthOf(read(nest(33)).statements)).toBe(32);
      expect(outlines(nest(33))[0]).toContain("\"a\" {  }");
    });

    it("should not fail on groups 50,000 deep", () => {
      const { problems: found, statements } = read(`${"@group {".repeat(50000)} a { } ${"}".repeat(50000)}`);

      expect(statements).toHaveLength(1);
      expect(found.every(problem => problem.code === "too-deep")).toBe(true);
      expect(found).toHaveLength(50000 - 32);
    });
  });

  describe("names that cannot be read", () => {
    it("should make a rule of a block with no name, and tell", () => {
      expect(outlines("{ shadow: 1; }")).toEqual(["\"\" { shadow: number<1>; }"]);
      expect(read("{ }").problems.map(problem => [problem.code, problem.offset, problem.length, problem.message])).toEqual([
        ["invalid-name", 0, 1, "A rule is named by one word, or by one text for a name that is no word. The rule was made all the same, named \"\"."],
      ]);
    });

    it("should make a rule of a block whose name is no word, named by what stands there", () => {
      expect(outlines("my button { }\n12 { }\n$x { }\n#fff { }")).toEqual(["\"my button\" {  }", "\"12\" {  }", "\"$x\" {  }", "\"#fff\" {  }"]);
      expect(problems("my button { }\n12 { }")).toEqual(["invalid-name:my button", "invalid-name:12"]);
    });

    it("should tell a :root what a sheet has in its place", () => {
      const source = ":root {\n  --gold: #fff;\n}";

      expect(outlines(source)).toEqual(["\":root\" {  }"]);
      expect(read(source).problems.map(problem => problem.code)).toEqual(["invalid-name", "invalid-statement"]);
      expect(read(source).problems[0]?.message).toBe("There is no :root here, since nothing is inherited. Named values are written outside every block, as $name: value; The rule was made all the same, named \":root\".");
    });
  });

  describe("braces that are missing or too many", () => {
    it("should close a rule where the next block starts, and tell once", () => {
      const source = "title {\n  shadow: 1;\n\nbody {\n  outline: 1;\n}";

      expect(outlines(source)).toEqual(["\"title\"! { shadow: number<1>; }", "\"body\" { outline: number<1>; }"]);
      expect(read(source).problems.map(problem => [problem.code, problem.offset, problem.length, problem.message])).toEqual([
        ["unclosed-block", 6, 1, "\"title\" is not closed. It was taken to end before \"body\", on line 4."],
      ]);
    });

    it("should end such a rule after its last piece", () => {
      expect(read("title {\n  shadow: 1;\n\nbody { }").statements[0]).toMatchObject({ start: 0, end: 20, closed: false });
    });

    it("should close three rules in a row, each where the next starts", () => {
      const source = "a {\nb {\nc {\nd { }";

      expect(outlines(source)).toEqual(["\"a\"! {  }", "\"b\"! {  }", "\"c\"! {  }", "\"d\" {  }"]);
      expect(problems(source)).toEqual(["unclosed-block:{", "unclosed-block:{", "unclosed-block:{"]);
    });

    it("should close a rule where a group starts, and where a block with no name does", () => {
      expect(outlines("a {\n@group g { b { } }")).toEqual(["\"a\"! {  }", "@group \"g\" [ \"b\" {  } ]"]);
      expect(outlines("a {\n{ }")).toEqual(["\"a\"! {  }", "\"\" {  }"]);
      expect(read("a {\n{ }").problems.map(problem => problem.message)).toContain("\"a\" is not closed. It was taken to end before \"{\", on line 2.");
    });

    it("should name a text that starts the next block as it is written", () => {
      expect(read("a {\n\"my row\" { }").problems[0]?.message).toBe("\"a\" is not closed. It was taken to end before \"my row\", on line 2.");
    });

    it("should close what is open at the end of the text", () => {
      expect(outlines("a {\n  shadow: 1;")).toEqual(["\"a\"! { shadow: number<1>; }"]);
      expect(read("a {\n  shadow: 1;").problems.map(problem => [problem.code, problem.message])).toEqual([["unclosed-block", "\"a\" is not closed. It runs to the end of the text."]]);
      expect(read("a {").statements[0]).toMatchObject({ start: 0, end: 3 });
    });

    it("should skip a closing brace that closes nothing", () => {
      expect(outlines("a { }\n}\nb { }")).toEqual(["\"a\" {  }", "\"b\" {  }"]);
      expect(read("a { }\n}").problems.map(problem => [problem.code, problem.offset, problem.message])).toEqual([["unexpected-close", 6, "This } closes nothing. It was skipped."]]);
    });

    it("should close a rule in a group where the next rule of the group starts, and leave the group whole", () => {
      const source = "@group g {\n  a {\n  b { }\n}\nc { }";

      expect(outlines(source)).toEqual(["@group \"g\" [ \"a\"! {  } \"b\" {  } ]", "\"c\" {  }"]);
      expect(problems(source)).toEqual(["unclosed-block:{"]);
    });
  });

  describe("a group that is not closed", () => {
    it("should end before the first block that starts no further right than it", () => {
      const source = "@group menu {\n  origin: 320 150;\n\n  resume { }\n  quit { }\n\nfooter {\n}";

      expect(outlines(source)).toEqual(["@group \"menu\"! [ origin: number<320> number<150>; \"resume\" {  } \"quit\" {  } ]", "\"footer\" {  }"]);
      expect(read(source).problems.map(problem => [problem.code, problem.offset, problem.length, problem.message])).toEqual([
        ["unclosed-block", 12, 1, "The group \"menu\" is not closed. It was taken to end before \"footer\", on line 7, which starts no further right than it."],
      ]);
    });

    it("should run to the end of the text when every block after it starts further right", () => {
      const source = "@group menu {\n  resume { }\n  quit { }";

      expect(outlines(source)).toEqual(["@group \"menu\"! [ \"resume\" {  } \"quit\" {  } ]"]);
      expect(read(source).problems.map(problem => problem.message)).toEqual(["The group \"menu\" is not closed. It runs to the end of the text."]);
    });

    it("should end before a group that starts no further right, too", () => {
      const source = "@group a {\n  x { }\n@group b {\n  y { }\n}";

      expect(outlines(source)).toEqual(["@group \"a\"! [ \"x\" {  } ]", "@group \"b\" [ \"y\" {  } ]"]);
    });

    it("should measure a group in a group against its own at-word", () => {
      const source = "@group outer {\n  @group inner {\n    a { }\n  b { }";

      expect(outlines(source)).toEqual(["@group \"outer\"! [ @group \"inner\"! [ \"a\" {  } ] \"b\" {  } ]"]);
      expect(read(source).problems.map(problem => problem.message)).toEqual([
        "The group \"outer\" is not closed. It runs to the end of the text.",
        "The group \"inner\" is not closed. It was taken to end before \"b\", on line 4, which starts no further right than it.",
      ]);
    });

    it("should end every group that is open where the outermost of them ends", () => {
      const source = "@group outer {\n  @group inner {\n    a { }\nb { }";

      expect(outlines(source)).toEqual(["@group \"outer\"! [ @group \"inner\"! [ \"a\" {  } ] ]", "\"b\" {  }"]);
      expect(problems(source)).toEqual(["unclosed-block:{", "unclosed-block:{"]);
    });

    it("should close a rule that is open where the group ends, and tell of both", () => {
      const source = "@group g {\n  a {\nb { }";

      expect(outlines(source)).toEqual(["@group \"g\"! [ \"a\"! {  } ]", "\"b\" {  }"]);
      expect(read(source).problems.map(problem => problem.message)).toEqual([
        "The group \"g\" is not closed. It was taken to end before \"b\", on line 3, which starts no further right than it.",
        "\"a\" is not closed. It was taken to end before \"b\", on line 3.",
      ]);
    });

    it("should never read a sheet whose groups are all closed by indentation", () => {
      const source = "@group g {\norigin: 5 5;\na { }\nb { }\n}\nc { }";

      expect(outlines(source)).toEqual(["@group \"g\" [ origin: number<5> number<5>; \"a\" {  } \"b\" {  } ]", "\"c\" {  }"]);
      expect(problems(source)).toEqual([]);
    });

    it("should leave the rules of a closed group in it when another block is left open at the end", () => {
      const source = "@group g {\na { }\n}\nnew {";

      expect(outlines(source)).toEqual(["@group \"g\" [ \"a\" {  } ]", "\"new\"! {  }"]);
    });

    it("should take a brace that closes a group for that group's, whatever the indentation says", () => {
      const source = "@group outer {\n  @group inner {\n    a { }\n  b { }\n}";

      expect(outlines(source)).toEqual(["@group \"outer\"! [ @group \"inner\" [ \"a\" {  } \"b\" {  } ] ]"]);
    });

    it("should end 50,000 groups that are open, each before the next, without going through them all for each", () => {
      const { problems: found, statements } = read("@group {\n".repeat(50000));

      expect(statements).toHaveLength(50000);
      expect(found).toHaveLength(50000);
    });

    it("should count a tab as one column", () => {
      expect(outlines("    @group g {\n\ta { }")).toEqual(["@group \"g\"! [  ]", "\"a\" {  }"]);
    });
  });

  it("should leave comments out, wherever they stand", () => {
    const source = "/* a */ title /* b */ { // c\n  shadow /* d */ : /* e */ 1 /* f */ ; // g\n} // h";

    expect(outlines(source)).toEqual(["\"title\" { shadow: number<1>; }"]);
    expect(problems(source)).toEqual([]);
  });

  it("should end a declaration at the end of its line though a comment follows it", () => {
    expect(outlines("a {\n  shadow: 1 // one\n  outline: 2 /* two */\n}")).toEqual(["\"a\" { shadow: number<1>; outline: number<2>; }"]);
  });

  it("should not end a declaration at a line that ends in a comment", () => {
    expect(outlines("a {\n  position: 1 /* x\n y */ 2;\n}")).toEqual(["\"a\" { position: number<1> number<2>; }"]);
  });
});
