import type { ITextDraw } from "@satd/model";

import type { ISheet } from "../../src/types/sheet.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont, EScope, ESeverity, MAX_GROUP_DEPTH, MAX_PALETTE_COLORS, MAX_PALETTES, parseDocument, serializeDocument, toFloat32 } from "@satd/model";
import { describe, expect, it } from "vitest";

import { COLOR_NAMES } from "../../src/consts/color.const.ts";
import { MAX_SHEET_DEPTH, MAX_SUGGESTION_SEARCHES } from "../../src/consts/sheet.const.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



/**
 * @description
 * Read a sheet, and take one of its TextDraws
 *
 * @param source - The text of the sheet
 * @param index - The place of the TextDraw in the document, which is the first if not given
 * @returns The TextDraw
 */
function draw(source: string, index: number = 0): ITextDraw {
  const textdraw = parseSheet(source).document.textdraws[index];

  invariant(isDefined(textdraw), `the sheet has a TextDraw at ${index}`);

  return textdraw;
}

/**
 * @description
 * Read the declarations of one rule, and take its TextDraw
 *
 * @param declarations - What stands between the braces of the rule
 * @returns The TextDraw
 */
function rule(declarations: string): ITextDraw {
  return draw(`a { ${declarations} }`);
}

/**
 * @description
 * Write the problems of a sheet as their codes and what they lie on
 *
 * @param source - The text of the sheet
 * @returns Each problem as its code, a colon and the characters it lies on
 */
function problems(source: string): Array<string> {
  return parseSheet(source).problems.map(problem => `${problem.code}:${source.slice(problem.offset, problem.offset + problem.length)}`);
}

/**
 * @description
 * Take the message of the first problem of a sheet
 *
 * @param source - The text of the sheet
 * @returns The message, or nothing for a sheet with no problem
 */
function message(source: string): string | undefined {
  return parseSheet(source).problems[0]?.message;
}

/**
 * @description
 * A TextDraw that has nothing but the defaults, under the id and the name a
 */
const PLAIN = createTextDraw({ id: "a", name: "a" });

describe("parseSheet", () => {
  describe("the document", () => {
    it("should read an empty sheet as a document with no name and no TextDraw", () => {
      expect(parseSheet("")).toEqual({ document: { version: 1, name: "", textdraws: [], groups: [], palettes: [] }, problems: [], outline: { rules: [], groups: [], definitions: [], palettes: [], settings: [], name: null } });
    });

    it("should name the document", () => {
      expect(parseSheet("@name \"Bank\";").document).toEqual({ version: 1, name: "Bank", textdraws: [], groups: [], palettes: [] });
      expect(parseSheet("@name \"say \\\"hi\\\" ñ\"").document.name).toBe("say \"hi\" ñ");
    });

    it("should make a TextDraw of each rule, in the order they are written", () => {
      const { document, problems: found } = parseSheet("first { }\nsecond { }\nthird { }");

      expect(document.textdraws.map(textdraw => textdraw.name)).toEqual(["first", "second", "third"]);
      expect(found).toEqual([]);
    });

    it("should give a rule that declares nothing the defaults", () => {
      expect(draw("a { }")).toEqual({ id: "a", name: "a", ...DEFAULT_TEXTDRAW });
      expect(draw("a { }")).toEqual(PLAIN);
    });

    it("should make a TextDraw that shares nothing with the defaults", () => {
      const textdraw = draw("a { }");

      expect(textdraw.position).not.toBe(DEFAULT_TEXTDRAW.position);
      expect(textdraw.preview.vehicleColors).not.toBe(DEFAULT_TEXTDRAW.preview.vehicleColors);
    });

    it("should make two TextDraws of two rules with one name", () => {
      expect(parseSheet("row { }\nrow { }").document.textdraws.map(textdraw => [textdraw.id, textdraw.name])).toEqual([["row", "row"], ["row#2", "row"]]);
    });

    it("should always give a document the model accepts", () => {
      const sources = ["", "a {", "a { id: \"x\"; } b { id: \"x\"; }", "{ } { }", "@group { origin: 9e99 1; a { } }", "a { position: (1 / 0) 2; shadow: 99999; text: \"~\"; font: 9; }"];

      for (const source of sources) {
        const { document } = parseSheet(source);
        const [error, read] = parseDocument(serializeDocument(document));

        expect(error, source).toBeNull();
        expect(read, source).toEqual(document);
      }
    });
  });

  describe("properties", () => {
    it("should set each field from its property", () => {
      const source = `button {
        id: "k1";
        scope: player;
        text: "~r~Go";
        position: 320 380;
        letter-size: 0.3 1.2;
        text-size: 16 220;
        alignment: center;
        color: #FF8800;
        use-box: true;
        box-color: #00000096;
        shadow: 0;
        outline: 1;
        background-color: #11223344;
        font: 3;
        proportional: false;
        selectable: true;
        preview-model: 411;
        preview-rotation: -16 0 -55;
        preview-zoom: 0.9;
        preview-vehicle-colors: 6 1;
      }`;

      expect(problems(source)).toEqual([]);
      expect(draw(source)).toEqual(createTextDraw({
        id: "k1",
        name: "button",
        scope: EScope.PLAYER,
        text: "~r~Go",
        position: { x: 320, y: 380 },
        letterSize: { x: 0.3, y: 1.2 },
        textSize: { x: 16, y: 220 },
        alignment: EAlignment.CENTER,
        color: 0xFF8800FF,
        useBox: true,
        boxColor: 0x00000096,
        shadow: 0,
        outline: 1,
        backgroundColor: 0x11223344,
        font: EFont.PRICEDOWN,
        proportional: false,
        selectable: true,
        preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 0.9, vehicleColors: [6, 1] },
      }));
    });

    it("should leave every field that is not written at its default", () => {
      expect(rule("outline: 1;")).toEqual({ ...PLAIN, outline: 1 });
      expect(rule("preview-zoom: 2;")).toEqual({ ...PLAIN, preview: { ...PLAIN.preview, zoom: 2 } });
    });

    it("should hold a float as the float32 nearest to what is written", () => {
      const textdraw = rule("position: 317.8 0.1; letter-size: 0.3 1.2; text-size: 100.1 33.3; preview-rotation: 0.1 -22.3 359.9; preview-zoom: 0.7;");

      expect(textdraw.position).toEqual({ x: Math.fround(317.8), y: Math.fround(0.1) });
      expect(textdraw.letterSize).toEqual({ x: Math.fround(0.3), y: Math.fround(1.2) });
      expect(textdraw.textSize).toEqual({ x: Math.fround(100.1), y: Math.fround(33.3) });
      expect(textdraw.preview.rotation).toEqual({ x: Math.fround(0.1), y: Math.fround(-22.3), z: Math.fround(359.9) });
      expect(textdraw.preview.zoom).toBe(Math.fround(0.7));
      expect(textdraw.position.x).not.toBe(317.8);
    });

    it("should hold a letter size written as 0.48 1.12 as the default one", () => {
      expect(rule("letter-size: 0.48 1.12;")).toEqual(PLAIN);
    });

    it("should hold the other numbers as they are written, whatever the game makes of them", () => {
      const textdraw = rule("shadow: 1.5; outline: 300; preview-model: 0.25; preview-vehicle-colors: -1.5 99999;");

      expect(textdraw.shadow).toBe(1.5);
      expect(textdraw.outline).toBe(300);
      expect(textdraw.preview.model).toBe(0.25);
      expect(textdraw.preview.vehicleColors).toEqual([-1.5, 99999]);
    });

    it("should hold every zero without a sign", () => {
      const textdraw = rule("shadow: -0; outline: (0 * -1); position: -0 (0 / -5); preview-vehicle-colors: -0 -0;");

      expect(Object.is(textdraw.shadow, 0)).toBe(true);
      expect(Object.is(textdraw.outline, 0)).toBe(true);
      expect(Object.is(textdraw.position.x, 0)).toBe(true);
      expect(Object.is(textdraw.position.y, 0)).toBe(true);
      expect(Object.is(textdraw.preview.vehicleColors[0], 0)).toBe(true);
    });

    it("should take a number with a sign, with a point in front, and with a comma after it", () => {
      expect(rule("position: -12.5, +.5;").position).toEqual({ x: -12.5, y: 0.5 });
    });

    it("should read a text with whatever it holds", () => {
      expect(rule(String.raw`text: "~r~Sprint ~w~(~k~~PED_SPRINT~) \"El Niño\" C:\\";`).text).toBe("~r~Sprint ~w~(~k~~PED_SPRINT~) \"El Niño\" C:\\");
      expect(rule("text: \"\";").text).toBe("");
      expect(rule(String.raw`text: "a\nb\u{E0B0}";`).text).toBe("a\nb\uE0B0");
    });

    it("should report nothing the game would refuse, which is for the model to say", () => {
      expect(problems("a { text: \"~r\"; shadow: 300; outline: -200; font: 4; text-size: -5 0; selectable: true; }")).toEqual([]);
      expect(problems(`a { text: "${"x".repeat(900)}"; }`)).toEqual([]);
    });
  });

  describe("colors", () => {
    it("should read every way a color is written", () => {
      expect(rule("color: #F2C14E80;").color).toBe(0xF2C14E80);
      expect(rule("color: #F2C14E;").color).toBe(0xF2C14EFF);
      expect(rule("color: #F80;").color).toBe(0xFF8800FF);
      expect(rule("color: #F80C;").color).toBe(0xFF8800CC);
      expect(rule("color: 0x000000B4;").color).toBe(0x000000B4);
      expect(rule("color: white;").color).toBe(0xFFFFFFFF);
      expect(rule("color: transparent;").color).toBe(0);
    });

    it("should read each of the names", () => {
      for (const [name, color] of Object.entries(COLOR_NAMES)) {
        expect(rule(`box-color: ${name};`).boxColor, name).toBe(color);
      }
    });

    it("should take red for the red of CSS, not for the game's", () => {
      expect(rule("color: red;").color).toBe(0xFF0000FF);
    });

    it("should refuse a name that is no color, with the one that was meant", () => {
      expect(problems("a { color: orangee; }")).toEqual(["invalid-value:orangee"]);
      expect(message("a { color: orangee; }")).toBe("\"orangee\" is not a color. Did you mean \"orange\"?");
      expect(message("a { color: banana; }")).toBe("\"banana\" is not a color.");
      expect(rule("color: orangee;").color).toBe(DEFAULT_TEXTDRAW.color);
    });

    it("should refuse a name in capitals", () => {
      expect(problems("a { color: Red; }")).toEqual(["invalid-value:Red"]);
      expect(message("a { color: Red; }")).toBe("\"Red\" is not a color. Did you mean \"red\"?");
    });

    it("should refuse a number and a text where a color goes", () => {
      expect(message("a { color: 255; }")).toBe("color takes a color, and 255 is a number. A color is written #RRGGBB or #RRGGBBAA.");
      expect(message("a { color: -1; }")).toBe("color takes a color, and -1 is a number. A color is written #RRGGBB or #RRGGBBAA.");
      expect(message("a { box-color: \"red\"; }")).toBe("box-color takes a color, and \"red\" is a text. A color is written #RRGGBB or #RRGGBBAA.");
    });

    it("should refuse a color after 0x that has not all eight digits", () => {
      expect(problems("a { color: 0xFF0000; }")).toEqual(["invalid-color:0xFF0000"]);
      expect(rule("color: 0xFF0000;").color).toBe(DEFAULT_TEXTDRAW.color);
    });
  });

  describe("one spelling for each value", () => {
    it("should take true and false for a switch, and nothing else", () => {
      expect(rule("use-box: true; proportional: false; selectable: true;")).toMatchObject({ useBox: true, proportional: false, selectable: true });
      expect(problems("a { use-box: 1; }")).toEqual(["invalid-value:1"]);
      expect(message("a { use-box: 1; }")).toBe("use-box takes true or false. 1 is written true.");
      expect(message("a { proportional: 0; }")).toBe("proportional takes true or false. 0 is written false.");
      expect(message("a { selectable: on; }")).toBe("selectable takes true or false.");
      expect(message("a { selectable: ture; }")).toBe("selectable takes true or false. Did you mean true?");
      expect(message("a { use-box: 2; }")).toBe("use-box takes true or false.");
      expect(rule("use-box: 1;").useBox).toBe(false);
    });

    it("should take left, center and right for an alignment, and nothing else", () => {
      expect(rule("alignment: left;").alignment).toBe(EAlignment.LEFT);
      expect(rule("alignment: center;").alignment).toBe(EAlignment.CENTER);
      expect(rule("alignment: right;").alignment).toBe(EAlignment.RIGHT);
      expect(message("a { alignment: 2; }")).toBe("alignment takes left, center or right. 2 is written center.");
      expect(message("a { alignment: 3; }")).toBe("alignment takes left, center or right. 3 is written right.");
      expect(message("a { alignment: 0; }")).toBe("alignment takes left, center or right.");
      expect(message("a { alignment: centre; }")).toBe("alignment takes left, center or right. Did you mean center?");
      expect(message("a { alignment: middle; }")).toBe("alignment takes left, center or right.");
      expect(message("a { alignment: \"center\"; }")).toBe("alignment takes left, center or right. Did you mean center?");
      expect(rule("alignment: 2;").alignment).toBe(EAlignment.LEFT);
    });

    it("should take global and player for a scope, and nothing else", () => {
      expect(rule("scope: global;").scope).toBe(EScope.GLOBAL);
      expect(rule("scope: player;").scope).toBe(EScope.PLAYER);
      expect(message("a { scope: 1; }")).toBe("scope takes global or player. 1 is written player.");
      expect(message("a { scope: Player; }")).toBe("scope takes global or player. Did you mean player?");
    });

    it("should take the six numbers for a font, and no name", () => {
      for (const font of Object.values(EFont)) {
        expect(rule(`font: ${font};`).font).toBe(font);
      }

      expect(rule("font: (2 + 2);").font).toBe(EFont.SPRITE);
      expect(rule("font: 2.0;").font).toBe(EFont.MENU);
      expect(problems("a { font: 6; }")).toEqual(["invalid-value:6"]);
      expect(message("a { font: 6; }")).toBe("font takes a number from 0 to 5: 0 to 3 draw text, 4 is a sprite and 5 a model preview. 6 is none of them, and a font has no name here.");
      expect(problems("a { font: -1; }")).toEqual(["invalid-value:-1"]);
      expect(problems("a { font: 1.5; }")).toEqual(["invalid-value:1.5"]);
      expect(problems("a { font: sprite; }")).toEqual(["invalid-value:sprite"]);
      expect(problems("a { font: pricedown; }")).toEqual(["invalid-value:pricedown"]);
      expect(rule("font: 6;").font).toBe(DEFAULT_TEXTDRAW.font);
    });

    it("should take a text for a text, and nothing else", () => {
      expect(message("a { text: Play; }")).toBe("text takes a text between double quotes, and Play is a word.");
      expect(message("a { text: 5; }")).toBe("text takes a text between double quotes, and 5 is a number.");
      expect(message("a { id: #fff; }")).toBe("id takes a text between double quotes, and #fff is a color.");
      expect(problems("a { text: 'Play'; }")).toEqual(["invalid-text:'Play'"]);
    });

    it("should take a number for a number, and nothing else", () => {
      expect(message("a { shadow: \"1\"; }")).toBe("shadow takes a number, and \"1\" is a text.");
      expect(message("a { position: left 4; }")).toBe("position takes a number, and left is a word.");
      expect(message("a { outline: #fff; }")).toBe("outline takes a number, and #fff is a color.");
    });

    it("should take no number with a unit or an exponent", () => {
      expect(problems("a { position: 12px 50%; letter-size: 1e5 .5; }")).toEqual(["invalid-number:12px", "invalid-number:50%", "invalid-number:1e5"]);
      expect(rule("position: 12px 7;").position).toEqual({ x: 0, y: 7 });
    });
  });

  describe("a value that cannot be read", () => {
    it("should set nothing, and leave the other values of its line to be used", () => {
      expect(rule("position: 320 4o;").position).toEqual({ x: 320, y: 0 });
      expect(rule("position: 4o 200;").position).toEqual({ x: 0, y: 200 });
      expect(rule("preview-rotation: 1 bad 3;").preview.rotation).toEqual({ x: 1, y: 0, z: 3 });
      expect(problems("a { position: 320 4o; }")).toEqual(["invalid-number:4o"]);
    });

    it("should leave its number as an earlier declaration of the block set it", () => {
      expect(rule("position: 10 20; position: 320 4o;").position).toEqual({ x: 320, y: 20 });
      expect(rule("color: red; color: #12;").color).toBe(0xFF0000FF);
    });

    it("should take the last value that could be read for each number", () => {
      expect(rule("outline: 1; outline: 2;").outline).toBe(2);
      expect(rule("position: 1 2; position: 3 4;").position).toEqual({ x: 3, y: 4 });
    });

    it("should warn of a property that is written twice in one block", () => {
      const source = "a {\n  outline: 1;\n  outline: 2;\n}";

      expect(parseSheet(source).problems).toEqual([{
        code: "duplicate-property",
        severity: ESeverity.WARNING,
        message: "outline is written twice in this block. The later one counts.",
        offset: 20,
        line: 3,
        column: 3,
        length: 7,
      }]);
    });

    it("should use the values that are given when one is missing, and tell", () => {
      expect(rule("position: 320;").position).toEqual({ x: 320, y: 0 });
      expect(rule("preview-rotation: 1 2;").preview.rotation).toEqual({ x: 1, y: 2, z: 0 });
      expect(problems("a { position: 320; }")).toEqual(["wrong-value-count:320"]);
      expect(message("a { position: 320; }")).toBe("position takes two values, and one is given.");
      expect(message("a { preview-rotation: 1 2; }")).toBe("preview-rotation takes three values, and two are given.");
      expect(problems("a { preview-rotation: 1 2; }")).toEqual(["wrong-value-count:1 2"]);
    });

    it("should read no value too many, and tell", () => {
      expect(rule("position: 1 2 3 4;").position).toEqual({ x: 1, y: 2 });
      expect(problems("a { position: 1 2 3 4; }")).toEqual(["wrong-value-count:3 4"]);
      expect(message("a { position: 1 2 3 4; }")).toBe("position takes two values. What follows is not read.");
      expect(rule("shadow: 1 2;").shadow).toBe(1);
      expect(message("a { shadow: 1 2; }")).toBe("shadow takes one value. What follows is not read.");
    });

    it("should not look at a value too many, whatever it is", () => {
      expect(problems("a { shadow: 1 $nothing (1 / 0); }")).toEqual(["wrong-value-count:$nothing (1 / 0)"]);
    });

    it("should set nothing from a declaration whose values cannot be told apart", () => {
      expect(rule("position: 8 + 4 2;").position).toEqual({ x: 0, y: 0 });
      expect(problems("a { position: 8 + 4 2; }")).toEqual(["arithmetic-outside-parentheses:+"]);
      expect(rule("position: 1 2; position: 8 - 4;").position).toEqual({ x: 1, y: 2 });
    });

    it("should set nothing from a declaration whose property is not known", () => {
      const source = "a {\n  colour: red;\n  outline: 1;\n}";

      expect(draw(source)).toEqual({ ...PLAIN, outline: 1 });
      expect(parseSheet(source).problems).toEqual([{
        code: "unknown-property",
        severity: ESeverity.ERROR,
        message: "There is no property \"colour\". It is written \"color\".",
        offset: 6,
        line: 2,
        column: 3,
        length: 6,
      }]);
    });

    it("should not look at the values of a property that is not known", () => {
      expect(problems("a { width: $nothing (1 / 0) bad; }")).toEqual(["unknown-property:width"]);
    });

    it("should refuse an origin in a rule", () => {
      expect(problems("a { origin: 5 5; }")).toEqual(["misplaced-property:origin"]);
      expect(message("a { origin: 5 5; }")).toBe("Only a group has an origin. A rule says where it is with position.");
      expect(draw("a { origin: 5 5; }")).toEqual(PLAIN);
    });

    it("should refuse a position in a group", () => {
      const source = "@group {\n  position: 4 4;\n  a { }\n}";

      expect(problems(source)).toEqual(["misplaced-property:position"]);
      expect(parseSheet(source).problems.map(problem => problem.message)).toEqual(["A group has no position. Its origin says where it is."]);
      expect(draw(source)).toEqual({ ...PLAIN, group: "" });
    });

    it("should not take a property in capitals for the property", () => {
      expect(problems("a { Color: red; }")).toEqual(["unknown-property:Color"]);
      expect(message("a { Color: red; }")).toBe("There is no property \"Color\". It is written \"color\".");
    });
  });

  describe("named values", () => {
    it("should put the value where the name stands, whatever its kind", () => {
      const source = "$gold: #F2C14E;\n$pad: 8;\n$label: \"Bank\";\n$side: center;\n$tint: white;\na { color: $gold; position: $pad 4; text: $label; alignment: $side; box-color: $tint; }";

      expect(problems(source)).toEqual([]);
      expect(draw(source)).toEqual({ ...PLAIN, color: 0xF2C14EFF, position: { x: 8, y: 4 }, text: "Bank", alignment: EAlignment.CENTER, boxColor: 0xFFFFFFFF });
    });

    it("should know a name in the whole sheet, above its definition and below it", () => {
      const source = "a { color: $gold; }\n$gold: #F2C14E;\nb { color: $gold; }";

      expect(problems(source)).toEqual([]);
      expect(draw(source, 0).color).toBe(0xF2C14EFF);
      expect(draw(source, 1).color).toBe(0xF2C14EFF);
    });

    it("should let a definition use the names above it", () => {
      const source = "$top: 150;\n$row: 18;\n$third: ($top + $row * 2);\n$same: $third;\na { position: $same $third; }";

      expect(problems(source)).toEqual([]);
      expect(draw(source).position).toEqual({ x: 186, y: 186 });
    });

    it("should not let a definition use a name below it", () => {
      const source = "$a: ($b + 1);\n$b: 1;\nx { shadow: $a; outline: $b; }";

      expect(problems(source)).toEqual(["unknown-variable:$b", "unknown-variable:$a"]);
      expect(parseSheet(source).problems.map(problem => problem.message)).toEqual(["Nothing above defines $b.", "$a has no value: what defines it could not be read."]);
      expect(draw(source)).toEqual({ ...createTextDraw({ id: "x", name: "x" }), outline: 1 });
    });

    it("should tell a name that nothing defines, with the one that was meant", () => {
      expect(problems("$gap: 12;\na { shadow: $gapp; }")).toEqual(["unknown-variable:$gapp"]);
      expect(message("$gap: 12;\na { shadow: $gapp; }")).toBe("Nothing defines $gapp. Did you mean $gap?");
      expect(message("a { shadow: $x; }")).toBe("Nothing defines $x.");
      expect(draw("$gap: 12;\na { shadow: $gapp; }").shadow).toBe(DEFAULT_TEXTDRAW.shadow);
    });

    it("should not take the dollar sign for a letter that two names share", () => {
      expect(message("$x: 1;\n$y: 2;\na { shadow: $w; }")).toBe("Nothing defines $w.");
      expect(message("$ab: 1;\na { shadow: $ac; }")).toBe("Nothing defines $ac. Did you mean $ab?");
      expect(message("$x: 1;\n$y: $w;")).toBe("Nothing above defines $w.");
    });

    it("should say the same of a name that nothing defines each time it is written, and look for it once", () => {
      const definitions = Array.from({ length: 3000 }, (_, index) => `$v${index}: 1;`).join("\n");
      const { problems: found } = parseSheet(`${definitions}\na {\n${"shadow: $vv;\n".repeat(30000)}}`);

      expect(found.filter(problem => problem.code === "unknown-variable")).toHaveLength(30000);
      expect(new Set(found.map(problem => problem.message))).toEqual(new Set(["Nothing defines $vv. Did you mean $v0?", "shadow is written twice in this block. The later one counts."]));
    });

    it("should look for the name that was meant for the first hundred names that nothing defines, and tell the others plainly", () => {
      const names = Array.from({ length: 150 }, (_, index) => `$gap${String.fromCharCode(97 + index % 26)}${String.fromCharCode(97 + Math.floor(index / 26))}`);
      const { problems: found } = parseSheet(`$gap: 1;\n${names.map(name => `a { shadow: ${name}; }`).join("\n")}`);

      expect(found).toHaveLength(150);
      expect(found.slice(0, MAX_SUGGESTION_SEARCHES).every(problem => problem.message.endsWith(". Did you mean $gap?"))).toBe(true);
      expect(found.slice(MAX_SUGGESTION_SEARCHES).map(problem => problem.message)).toEqual(names.slice(MAX_SUGGESTION_SEARCHES).map(name => `Nothing defines ${name}.`));
    });

    it("should read 20,000 definitions that each use a name nothing defines, without measuring each against all the others", () => {
      const { problems: found } = parseSheet(Array.from({ length: 20000 }, (_, index) => `$v${index}: $w${index};`).join("\n"));

      expect(found).toHaveLength(20000);
      expect(found[1]?.message).toBe("Nothing above defines $w1.");
    });

    it("should let the later definition of a name count, and warn", () => {
      const source = "$a: 1;\n$b: $a;\n$a: 5;\nx { shadow: $a; outline: $b; }";

      expect(draw(source)).toMatchObject({ shadow: 5, outline: 1 });
      expect(parseSheet(source).problems).toEqual([{
        code: "duplicate-definition",
        severity: ESeverity.WARNING,
        message: "$a is defined twice. The later definition counts.",
        offset: 15,
        line: 3,
        column: 1,
        length: 2,
      }]);
    });

    it("should keep the earlier definition when the later one cannot be read", () => {
      const source = "$a: 1;\n$a: #12;\nx { shadow: $a; }";

      expect(draw(source).shadow).toBe(1);
      expect(problems(source)).toEqual(["duplicate-definition:$a", "invalid-color:#12"]);
    });

    it("should tell a broken definition where it stands, and again at each place that uses it", () => {
      const source = "$title: #12;\na { color: $title; }\nb { color: $title; }";

      expect(problems(source)).toEqual(["invalid-color:#12", "unknown-variable:$title", "unknown-variable:$title"]);
      expect(parseSheet(source).problems[1]?.message).toBe("$title has no value: what defines it could not be read.");
    });

    it("should give a definition one value", () => {
      expect(problems("$size: 0.3 1.2;\na { letter-size: $size 1; }")).toEqual(["wrong-value-count:1.2"]);
      expect(message("$size: 0.3 1.2;")).toBe("A named value takes one value. What follows is not read.");
      expect(draw("$size: 0.3 1.2;\na { letter-size: $size 1; }").letterSize).toEqual({ x: Math.fround(0.3), y: 1 });
      expect(problems("$empty: ;")).toEqual(["expected-value::"]);
    });

    it("should check a value where its name is used", () => {
      expect(message("$gold: #F2C14E;\na { shadow: $gold; }")).toBe("shadow takes a number, and $gold is a color.");
      expect(message("$side: middle;\na { alignment: $side; }")).toBe("alignment takes left, center or right.");
      expect(problems("$side: middle;")).toEqual([]);
    });

    it("should put nothing into a text", () => {
      expect(draw("$gold: 5;\na { text: \"$gold\"; }").text).toBe("$gold");
    });

    it("should take the document's name from the last statement that names it, and warn", () => {
      const source = "@name \"One\";\n@name \"Two\";";

      expect(parseSheet(source).document.name).toBe("Two");
      expect(parseSheet(source).problems.map(problem => [problem.code, problem.severity, problem.offset, problem.message])).toEqual([
        ["duplicate-definition", ESeverity.WARNING, 13, "The document is named twice. The later name counts."],
      ]);
    });

    it("should name a document by a text, and nothing else", () => {
      expect(problems("@name Bank;")).toEqual(["invalid-value:Bank"]);
      expect(message("@name Bank;")).toBe("@name takes a text between double quotes.");
      expect(problems("@name \"A\" \"B\";")).toEqual(["wrong-value-count:\"B\""]);
      expect(message("@name \"A\" \"B\";")).toBe("@name takes one value. What follows is not read.");
      expect(parseSheet("@name \"One\";\n@name 5;").document.name).toBe("One");
    });

    it("should find nothing for a name every object has", () => {
      expect(problems("a { shadow: $constructor; text: $toString; }")).toEqual(["unknown-variable:$constructor", "unknown-variable:$toString"]);
    });
  });

  describe("palettes", () => {
    /**
     * @description
     * Two palettes, of which each has a gold
     */
    const SHOPS = "@palette Shop {\n  $gold: #F2C14E;\n  $ink: #10141F;\n}\n\n@palette \"Los Santos\" {\n  $gold: #C8553D;\n}\n\n";

    it("should give a palette and each of its colors the id its name gives", () => {
      expect(parseSheet(SHOPS).problems).toEqual([]);
      expect(parseSheet(SHOPS).document.palettes).toEqual([
        { id: "Shop", name: "Shop", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0x10141FFF }] },
        { id: "Los Santos", name: "Los Santos", colors: [{ id: "gold", name: "gold", color: 0xC8553DFF }] },
      ]);
      expect(parseSheet("@palette a { } @palette a { }").document.palettes).toEqual([{ id: "a", name: "a", colors: [] }, { id: "a#2", name: "a", colors: [] }]);
    });

    it("should have a color follow the one its name stands for, and keep the number beside it", () => {
      const source = `${SHOPS}a { color: $ink; box-color: $Shop.gold; background-color: $Los_Santos.gold; }`;

      expect(parseSheet(source).problems).toEqual([]);
      expect(draw(source)).toEqual(createTextDraw({
        id: "a",
        name: "a",
        color: 0x10141FFF,
        boxColor: 0xF2C14EFF,
        backgroundColor: 0xC8553DFF,
        named: { color: { palette: "Shop", color: "ink" }, boxColor: { palette: "Shop", color: "gold" }, backgroundColor: { palette: "Los Santos", color: "gold" } },
      }));
    });

    it("should take a whole number from 0 to 255 behind it as an alpha of its own", () => {
      const read = (value: string): ITextDraw => draw(`$half: 128;\n${SHOPS}a { color: ${value}; }`);

      expect(read("$ink 224")).toMatchObject({ color: 0x10141FE0, named: { color: { palette: "Shop", color: "ink", alpha: 224 } } });
      expect(read("$ink 0").color).toBe(0x10141F00);
      expect(read("$ink, $half").color).toBe(0x10141F80);
      expect(read("$ink ($half + 1)").color).toBe(0x10141F81);
      expect(read("$ink 255").named).toEqual({ color: { palette: "Shop", color: "ink", alpha: 255 } });
    });

    it("should leave the color unread where that alpha is none", () => {
      for (const alpha of ["256", "-1", "1.5", "red", "\"x\"", "#FFF"]) {
        const source = `${SHOPS}a { color: $ink ${alpha}; }`;

        expect(problems(source)).toEqual([`invalid-value:${alpha}`]);
        expect(message(source)).toBe(`An alpha is a whole number from 0 to 255, and ${alpha} is none.`);
        expect(draw(source)).toEqual(PLAIN);
      }

      expect(problems(`${SHOPS}a { color: $ink 12x; }`)).toEqual(["invalid-number:12x"]);
      expect(draw(`${SHOPS}a { color: $ink; color: $ink $nope; }`)).toMatchObject({ color: 0x10141FFF, named: { color: { palette: "Shop", color: "ink" } } });
    });

    it("should say that no other color takes one, and that nothing comes behind it", () => {
      expect(problems(`${SHOPS}a { color: #FFF 128; }`)).toEqual(["wrong-value-count:128"]);
      expect(message(`${SHOPS}a { color: #FFF 128; }`)).toBe("Only a color of a palette takes an alpha of its own. Write it in the last two digits.");
      expect(message("a { color: red 1 2; }")).toBe("Only a color of a palette takes an alpha of its own. Write it in the last two digits.");
      expect(draw("a { color: red 1 2; }").color).toBe(0xFF0000FF);
      expect(problems(`${SHOPS}a { color: $ink 1 2 3; }`)).toEqual(["wrong-value-count:2 3"]);
      expect(message(`${SHOPS}a { color: $ink 1 2 3; }`)).toBe("color takes a color and an alpha of its own. What follows is not read.");
    });

    it("should tell a name that two palettes have, once, with what to write", () => {
      expect(problems(`${SHOPS}a { color: $gold; }`)).toEqual(["ambiguous-variable:$gold"]);
      expect(message(`${SHOPS}a { color: $gold; }`)).toBe("$gold is in both Shop and Los Santos. Write $Shop.gold or $Los_Santos.gold.");
      expect(problems(`${SHOPS}a { color: $gold 128; }`)).toEqual(["ambiguous-variable:$gold"]);
      expect(message(`${SHOPS}@palette "3" { $gold: red; }\na { color: $gold; }`)).toBe("$gold is in Shop, Los Santos and 3. Write $Shop.gold, $Los_Santos.gold or $_3.gold.");
      expect(draw(`${SHOPS}a { color: $gold; }`)).toEqual(PLAIN);
    });

    it("should tell a name that one palette has twice as defined twice, in capitals or not, and take the later that could be read", () => {
      const source = "@palette a {\n  $gold: #111;\n  $ink: #222;\n  $Gold: #333;\n  $gold: #12;\n}\nb { color: $gold; }";

      expect(problems(source)).toEqual(["duplicate-definition:$Gold", "duplicate-definition:$gold", "invalid-color:#12"]);
      expect(parseSheet(source).document.palettes[0]?.colors).toEqual([{ id: "ink", name: "ink", color: 0x222222FF }, { id: "Gold", name: "Gold", color: 0x333333FF }]);
      expect(draw(source)).toMatchObject({ color: 0x333333FF, named: { color: { palette: "a", color: "Gold" } } });
      expect(message("@palette a { $x: red; $x: red; }")).toBe("$x is defined twice in this palette. The later definition counts.");
      expect(message("@palette a { $x: red; $X: red; }")).toBe("$x and $X are one name, which is defined twice in this palette. The later definition counts.");
    });

    it("should mean a named value of the text before a color of the same name", () => {
      const source = `${SHOPS}$ink: #ABC;\na { color: $ink; }\nb { color: $Shop.ink; }`;

      expect(parseSheet(source).problems).toEqual([]);
      expect(draw(source)).toEqual(createTextDraw({ id: "a", name: "a", color: 0xAABBCCFF }));
      expect(draw(source, 1).named).toEqual({ color: { palette: "Shop", color: "ink" } });
    });

    it("should have what a named value is used for follow the color of a palette that names", () => {
      const source = `${SHOPS}$title: $ink;\n$again: $title;\na { color: $again; box-color: $title 5; }`;

      expect(parseSheet(source).problems).toEqual([]);
      expect(draw(source).named).toEqual({ color: { palette: "Shop", color: "ink" }, boxColor: { palette: "Shop", color: "ink", alpha: 5 } });
      expect(problems(`$title: $ink;\n${SHOPS}`)).toEqual(["unknown-variable:$ink"]);
    });

    it("should have what a group shares follow, but for what says another color itself", () => {
      const source = `${SHOPS}@group g {\n  color: $ink 9;\n  a { }\n  b { color: #FFF; }\n  c { color: $Shop.gold; }\n  d { color: $nope; }\n}`;

      expect(parseSheet(source).document.textdraws.map(({ named }) => named?.color)).toEqual([{ palette: "Shop", color: "ink", alpha: 9 }, undefined, { palette: "Shop", color: "gold" }, { palette: "Shop", color: "ink", alpha: 9 }]);
    });

    it("should take the last color of a rule that could be read, with what it follows or without", () => {
      expect(draw(`${SHOPS}a { color: $ink; color: #FFF; }`)).toEqual(createTextDraw({ id: "a", name: "a", color: 0xFFFFFFFF }));
      expect(draw(`${SHOPS}a { color: #FFF; color: $ink; }`).named).toEqual({ color: { palette: "Shop", color: "ink" } });
      expect(draw(`${SHOPS}a { color: $ink; color: $gold; }`).named).toEqual({ color: { palette: "Shop", color: "ink" } });
    });

    it("should take a color name and a named value for a color, and nothing that is none", () => {
      expect(parseSheet("$base: #123;\n$word: red;\n@palette a { $x: $base; $y: $word; $z: blue; $again: $x; }").document.palettes[0]?.colors.map(({ color }) => color)).toEqual([0x112233FF, 0xFF0000FF, 0x0000FFFF, 0x112233FF]);
      expect(problems("@palette a { $x: 5; $y: \"y\"; $z: banana; $w: $x; }")).toEqual(["invalid-value:5", "invalid-value:\"y\"", "invalid-value:banana", "unknown-variable:$x"]);
      expect(message("@palette a { $x: 5; }")).toBe("A palette takes a color, and 5 is a number. A color is written #RRGGBB or #RRGGBBAA.");
      expect(message("@palette a { $z: gol; }")).toBe("\"gol\" is not a color. Did you mean \"gold\"?");
      expect(message("@palette a { $z: red blue; }")).toBe("A color of a palette takes one value. What follows is not read.");
    });

    it("should tell a color whose definition cannot be read there, and again where it is used, and know its name all the same", () => {
      expect(problems(`${SHOPS}@palette b { $ink: #12; }\na { color: $ink; box-color: $b.ink; }`)).toEqual(["invalid-color:#12", "ambiguous-variable:$ink", "unknown-variable:$b.ink"]);
      expect(parseSheet("@palette b { $ink: #12; }").document.palettes).toEqual([{ id: "b", name: "b", colors: [] }]);
    });

    it("should refuse a name no color can have", () => {
      const long = "x".repeat(32);

      expect(problems(`@palette a { $${long}: red; $Shop.gold: red; }`)).toEqual([`invalid-name:$${long}`, "invalid-name:$Shop.gold"]);
      expect(message(`@palette a { $${long}: red; }`)).toBe("The name of a color has 31 characters at most. This one was not read.");
      expect(message("@palette a { $Shop.gold: red; }")).toBe("A color is defined by its name alone: $gold. This one was not read.");
      expect(message("$Shop.gold: red;")).toBe("A named value has no point in its name. A color of a palette is defined in its @palette. This one was not read.");
      expect(parseSheet("$Shop.gold: red;").outline.definitions).toEqual([]);
      expect(parseSheet(`@palette a { $${"x".repeat(31)}: red; }`).problems).toEqual([]);
    });

    it("should suggest a color of a palette for a name that is near one", () => {
      expect(message(`${SHOPS}a { color: $inkk; }`)).toBe("Nothing defines $inkk. Did you mean $ink?");
      expect(message(`${SHOPS}a { color: $Shop.gld; }`)).toBe("Nothing defines $Shop.gld. Did you mean $Shop.gold?");
      expect(message(`${SHOPS}a { color: $Bank.gold; }`)).toBe("Nothing defines $Bank.gold.");
    });

    it("should read no more palettes, and no more colors of one, than a document holds, and give a document the model accepts", () => {
      const many = parseSheet(Array.from({ length: MAX_PALETTES + 1 }, (_, index) => `@palette p${index} { $c${index}: red; }`).join("\n"));
      const full = parseSheet(`@palette a {\n${Array.from({ length: MAX_PALETTE_COLORS + 2 }, (_, index) => `$c${index}: red;`).join("\n")}\n}\nb { color: $c${MAX_PALETTE_COLORS}; }`);

      expect(many.document.palettes).toHaveLength(MAX_PALETTES);
      expect(many.outline.palettes.at(-1)?.id).toBeNull();
      expect(many.problems.map(({ code, message: said }) => [code, said])).toEqual([["too-many", "A sheet has 64 palettes at most. This one was not read."]]);
      expect(full.document.palettes[0]?.colors).toHaveLength(MAX_PALETTE_COLORS);
      expect(full.problems.map(({ code }) => code)).toEqual(["too-many", "too-many", "unknown-variable"]);
      expect(parseDocument(serializeDocument(many.document))[1]).toEqual(many.document);
      expect(parseDocument(serializeDocument(full.document))[1]).toEqual(full.document);
    });

    it("should tell where each palette and each of its colors stands", () => {
      const source = "@palette \"Los Santos\" {\n  $gold: #F2C14E;\n  $ink: #12;\n}\n$t: $gold;\na { color: $t 7; }";
      const { definitions, palettes, rules } = parseSheet(source).outline;
      const [palette] = palettes;

      expect(palette).toMatchObject({ id: "Los Santos", name: "Los Santos", word: "Los_Santos", head: { start: 0, end: 21 }, open: 22, closed: true, start: 0, end: 56 });
      expect(palette?.definitions).toEqual([
        { name: "$gold", value: { start: 33, end: 40, kind: "color", value: 0xF2C14EFF }, holds: "color", start: 26, end: 41 },
        { name: "$ink", value: { start: 50, end: 53, kind: "invalid", value: null }, holds: null, start: 44, end: 54 },
      ]);
      expect(definitions).toMatchObject([{ name: "$t", holds: "color", value: { value: 0xF2C14EFF, named: { palette: "Los Santos", color: "gold" } } }]);
      expect(rules[0]?.declarations[0]?.values).toMatchObject([{ kind: "variable", value: 0xF2C14E07, named: { palette: "Los Santos", color: "gold", alpha: 7 } }, { kind: "number", value: 7 }]);
    });
  });

  describe("arithmetic", () => {
    it("should work out what stands in parentheses, wherever a number can stand", () => {
      const source = "$top: 150;\n$row: 18;\nthird { position: 320 ($top + $row * 2); shadow: (1 + 1); preview-zoom: (5 / 2); }";

      expect(problems(source)).toEqual([]);
      expect(draw(source)).toMatchObject({ position: { x: 320, y: 186 }, shadow: 2, preview: { zoom: 2.5 } });
    });

    it("should bring the result to a float32 once, at the end", () => {
      expect(rule("position: (200.5 + 9.8) 0;").position.x).toBe(Math.fround(210.3));
      expect(rule("position: (0.1 + 0.2) 0;").position.x).toBe(Math.fround(0.1 + 0.2));
      expect(rule("shadow: (0.1 + 0.2);").shadow).toBe(0.1 + 0.2);
    });

    it("should take a sign in front of a variable and of parentheses", () => {
      expect(draw("$pad: 8;\na { position: -$pad -(2 + 2); }").position).toEqual({ x: -8, y: -4 });
    });

    it("should tell a result that is not finite, and set nothing", () => {
      const source = "a { letter-size: 0.3 (1.2 / 0); shadow: (0 / 0); }";

      expect(problems(source)).toEqual(["non-finite-number:(1.2 / 0)", "non-finite-number:(0 / 0)"]);
      expect(message(source)).toBe("(1.2 / 0) does not give a number.");
      expect(draw(source)).toEqual({ ...PLAIN, letterSize: { x: Math.fround(0.3), y: PLAIN.letterSize.y } });
    });

    it("should tell a number too large for the float32 its field holds, and set nothing", () => {
      expect(problems("a { position: 4e38 1; }")).toEqual(["invalid-number:4e38"]);
      expect(problems(`a { position: 4${"0".repeat(38)} 1; }`)).toEqual([`non-finite-number:4${"0".repeat(38)}`]);
      expect(message(`a { position: 4${"0".repeat(38)} 1; }`)).toBe(`4${"0".repeat(38)} is too large for the 32-bit float that position is held in.`);
      expect(rule(`position: 4${"0".repeat(38)} 1;`).position).toEqual({ x: 0, y: 1 });
      expect(rule(`shadow: 4${"0".repeat(38)};`).shadow).toBe(4e38);
      expect(rule(`position: 3${"0".repeat(38)} 1;`).position.x).toBe(Math.fround(3e38));
    });

    it("should tell a number with too many digits to be a number", () => {
      const digits = "9".repeat(400);

      expect(problems(`a { shadow: ${digits}; }`)).toEqual([`non-finite-number:${digits}`]);
      expect(rule(`shadow: ${digits};`).shadow).toBe(DEFAULT_TEXTDRAW.shadow);
    });

    it("should tell what is no arithmetic", () => {
      expect(problems("a { shadow: (1 + ); }")).toEqual(["invalid-expression:)"]);
      expect(problems("a { shadow: (2 * red); }")).toEqual(["invalid-expression:red"]);
      expect(rule("shadow: (1 + );").shadow).toBe(DEFAULT_TEXTDRAW.shadow);
    });

    it("should take numbers for arithmetic, and no other kind of value", () => {
      const source = "$gold: #F2C14E;\n$label: \"x\";\n$side: left;\na { shadow: ($gold + 1); outline: ($label); preview-model: -$side; }";

      expect(problems(source)).toEqual(["invalid-expression:$gold", "invalid-expression:$label", "invalid-expression:$side"]);
      expect(parseSheet(source).problems.map(problem => problem.message)).toEqual([
        "$gold holds a color, and arithmetic takes numbers.",
        "$label holds a text, and arithmetic takes numbers.",
        "$side holds a word, and arithmetic takes numbers.",
      ]);
    });

    it("should tell a name that nothing defines in arithmetic", () => {
      expect(problems("a { shadow: ($x + 1); }")).toEqual(["unknown-variable:$x"]);
    });
  });

  describe("the groups of the document", () => {
    /**
     * @description
     * Tell which groups a sheet has, and which one each of its TextDraws is in
     *
     * @param source - The text of the sheet
     * @returns Each group as its id, its name and the one it is in, and the group of each TextDraw
     */
    const list = (source: string) => {
      const { document } = parseSheet(source);

      return [document.groups.map(({ group, id, name }) => [id, name, group]), document.textdraws.map(textdraw => textdraw.group)];
    };

    it("should be the groups of the sheet, with their names and what is in them", () => {
      expect(list("a { }\n@group card {\n  b { }\n  @group \"the button\" {\n    c { }\n  }\n}\nd { }")).toEqual([[["card", "card", null], ["the button", "the button", "card"]], [null, "card", "the button", null]]);
    });

    it("should have an empty name where none is written", () => {
      expect(list("@group {\n  a { }\n}\n@group {\n  b { }\n}")).toEqual([[["", "", null], ["#2", "", null]], ["", "#2"]]);
    });

    it("should not have a group nothing stands in, which takes no id from another either", () => {
      expect(list("@group g {\n  origin: 1 1;\n}\n@group g {\n  @group h { }\n  a { }\n}")).toEqual([[["g", "g", null]], ["g"]]);
      expect(parseSheet("@group g { }").outline.groups.map(group => group.id)).toEqual([null]);
    });

    it("should have the id a group writes, and the one its name gives when a group above has that", () => {
      const source = "@group g {\n  id: \"x\";\n  a { }\n}\n@group g {\n  id: \"x\";\n  b { }\n}\n@group x {\n  c { }\n}";

      expect(list(source)[0]).toEqual([["x", "g", null], ["g", "g", null], ["x#2", "x", null]]);
      expect(problems(source)).toEqual(["duplicate-id:\"x\""]);
      expect(message(source)).toBe("A group above has the id \"x\". This one took the id its name gives, \"g\".");
    });

    it("should tell the id of a group from that of a TextDraw, and share it with none", () => {
      const source = "@group panel {\n  id: \"k\";\n  panel { }\n}";

      expect(list(source)).toEqual([[["k", "panel", null]], ["k"]]);
      expect(parseSheet(source).document.textdraws[0]?.id).toBe("panel");
      expect(problems(source)).toEqual([]);
    });

    it("should have what stands in a group that is too deep be in the deepest there is", () => {
      const count = MAX_SHEET_DEPTH + 1;
      const { document } = parseSheet(`${Array.from({ length: count }, (_, index) => `@group g${index} {`).join("\n")}\na { }\n${"}".repeat(count)}`);

      expect(document.groups).toHaveLength(MAX_GROUP_DEPTH);
      expect(document.textdraws[0]?.group).toBe(`g${MAX_GROUP_DEPTH - 1}`);
    });
  });

  describe("groups", () => {
    it("should draw nothing for a group", () => {
      expect(parseSheet("@group panel { origin: 1 2; shadow: 1; }").document.textdraws).toEqual([]);
    });

    it("should add the origin of a group to the position of its rules", () => {
      const source = "@group panel {\n  origin: 200 140;\n  title { position: 8 4; }\n  back { }\n}\nout { position: 8 4; }";

      expect(problems(source)).toEqual([]);
      expect(draw(source, 0).position).toEqual({ x: 208, y: 144 });
      expect(draw(source, 1).position).toEqual({ x: 200, y: 140 });
      expect(draw(source, 2).position).toEqual({ x: 8, y: 4 });
    });

    it("should add the origins of the groups around a rule, the outermost first", () => {
      const source = "@group a {\n  origin: 200 140;\n  @group b {\n    origin: 8 26;\n    @group c {\n      origin: -1 0.5;\n      deep { position: 1 1; }\n    }\n    mid { }\n  }\n}";

      expect(draw(source, 0).position).toEqual({ x: 208, y: 167.5 });
      expect(draw(source, 1).position).toEqual({ x: 208, y: 166 });
    });

    it("should bring the sum to a float32 once, after everything was added", () => {
      expect(draw("@group { origin: 200.5 0; a { position: 9.8 0; } }").position.x).toBe(Math.fround(210.3));
      expect(draw("@group { origin: 239.7 0; a { position: 26.3 0; } }").position.x).toBe(toFloat32(239.7 + 26.3));
      expect(draw("@group { origin: 0.1 0; @group { origin: 0.2 0; a { position: 0.3 0; } } }").position.x).toBe(toFloat32(0.1 + 0.2 + 0.3));
    });

    it("should take an origin that is left out for 0 0, each number on its own", () => {
      expect(draw("@group { a { position: 8 4; } }").position).toEqual({ x: 8, y: 4 });
      expect(draw("@group { origin: 200 bad; a { position: 8 4; } }").position).toEqual({ x: 208, y: 4 });
      expect(draw("@group { origin: 200; a { } }").position).toEqual({ x: 200, y: 0 });
    });

    it("should read an origin wherever in the group it stands", () => {
      expect(draw("@group { a { position: 8 4; } origin: 200 140; }").position).toEqual({ x: 208, y: 144 });
    });

    it("should work an origin out from names and arithmetic", () => {
      expect(draw("$left: 100;\n@group { origin: ($left * 2) -$left; a { } }").position).toEqual({ x: 200, y: -100 });
    });

    it("should add the offset to the x of a text size that is a place, for every font and every alignment", () => {
      const table = Object.values(EFont).map(font => ["left", "center", "right"].map(alignment =>
        draw(`@group { origin: 200 140; a { font: ${font}; alignment: ${alignment}; text-size: 240 12; } }`).textSize));

      expect(table).toEqual([
        [{ x: 440, y: 12 }, { x: 240, y: 12 }, { x: 440, y: 12 }],
        [{ x: 440, y: 12 }, { x: 240, y: 12 }, { x: 440, y: 12 }],
        [{ x: 440, y: 12 }, { x: 240, y: 12 }, { x: 440, y: 12 }],
        [{ x: 440, y: 12 }, { x: 240, y: 12 }, { x: 440, y: 12 }],
        [{ x: 240, y: 12 }, { x: 240, y: 12 }, { x: 240, y: 12 }],
        [{ x: 240, y: 12 }, { x: 240, y: 12 }, { x: 240, y: 12 }],
      ]);
    });

    it("should leave a text size nobody wrote at its default, wherever the rule stands", () => {
      for (const font of Object.values(EFont)) {
        expect(draw(`@group { origin: 200 140; a { font: ${font}; } }`).textSize).toEqual({ x: 1280, y: 1280 });
      }
    });

    it("should not take a text size of 1280 1280 written in a group for one that is left out", () => {
      expect(draw("@group { origin: 200 140; a { text-size: 1280 1280; } }").textSize).toEqual({ x: 1480, y: 1280 });
    });

    it("should add the offset to the x of a text size alone when only the x is written", () => {
      expect(draw("@group { origin: 200 140; a { text-size: 240; } }").textSize).toEqual({ x: 440, y: 1280 });
      expect(draw("@group { origin: 200 140; a { text-size: bad 12; } }").textSize).toEqual({ x: 1280, y: 12 });
    });

    it("should give the three examples of the reference, one for each alignment", () => {
      const source = "@group {\n  origin: 200 140;\n  a { position: 0 0; text-size: 240 12; }\n  b { position: 120 0; text-size: 12 240; alignment: center; }\n  c { position: 240 0; text-size: 480 12; alignment: right; }\n}";

      expect(draw(source, 0)).toMatchObject({ position: { x: 200, y: 140 }, textSize: { x: 440, y: 12 } });
      expect(draw(source, 1)).toMatchObject({ position: { x: 320, y: 140 }, textSize: { x: 12, y: 240 } });
      expect(draw(source, 2)).toMatchObject({ position: { x: 440, y: 140 }, textSize: { x: 680, y: 12 } });
    });

    it("should add nothing to any other field", () => {
      const inside = draw("@group { origin: 200 140; a { letter-size: 1 2; preview-rotation: 1 2 3; preview-zoom: 4; shadow: 5; } }");

      expect(inside).toEqual({ ...PLAIN, group: "", position: { x: 200, y: 140 }, letterSize: { x: 1, y: 2 }, shadow: 5, preview: { ...PLAIN.preview, rotation: { x: 1, y: 2, z: 3 }, zoom: 4 } });
    });

    it("should share the declarations of a group with its rules", () => {
      const source = "@group menu {\n  letter-size: 0.3 1.2;\n  alignment: center;\n  outline: 1;\n  font: 2;\n  scope: player;\n  text: \"Row\";\n  a { }\n  b { text: \"B\"; }\n}\nc { }";

      expect(problems(source)).toEqual([]);
      expect(draw(source, 0)).toEqual({ ...PLAIN, group: "menu", letterSize: { x: Math.fround(0.3), y: Math.fround(1.2) }, alignment: EAlignment.CENTER, outline: 1, font: EFont.MENU, scope: EScope.PLAYER, text: "Row" });
      expect(draw(source, 1).text).toBe("B");
      expect(draw(source, 2)).toEqual(createTextDraw({ id: "c", name: "c" }));
    });

    it("should share a declaration wherever in the group it stands", () => {
      expect(draw("@group { a { } outline: 1; }").outline).toBe(1);
    });

    it("should let a rule's own declaration win over its group's", () => {
      expect(draw("@group { outline: 1; a { outline: 0; } }").outline).toBe(0);
      expect(draw("@group { outline: 1; a { outline: 0; } b { } }", 1).outline).toBe(1);
    });

    it("should let the nearer group win over the one around it", () => {
      const source = "@group { color: red; shadow: 0; @group { color: blue; a { } } b { } }";

      expect(draw(source, 0)).toMatchObject({ color: 0x0000FFFF, shadow: 0 });
      expect(draw(source, 1)).toMatchObject({ color: 0xFF0000FF, shadow: 0 });
    });

    it("should share each number of a property on its own", () => {
      expect(draw("@group { letter-size: 0.3 1.2; @group { letter-size: 0.5 bad; a { } } }").letterSize).toEqual({ x: 0.5, y: Math.fround(1.2) });
      expect(draw("@group { letter-size: 0.3 1.2; a { letter-size: bad 2; } }").letterSize).toEqual({ x: Math.fround(0.3), y: 2 });
    });

    it("should share a text size as a place or as a size, by what each rule is", () => {
      const source = "@group p {\n  origin: 200 140;\n  text-size: 240 10;\n  a { }\n  @group q {\n    alignment: center;\n    c { }\n  }\n}";

      expect(draw(source, 0).textSize).toEqual({ x: 440, y: 10 });
      expect(draw(source, 1).textSize).toEqual({ x: 240, y: 10 });
    });

    it("should warn of a property that is written twice in one group", () => {
      expect(problems("@group { outline: 1; outline: 2; a { } }")).toEqual(["duplicate-property:outline"]);
      expect(draw("@group { outline: 1; outline: 2; a { } }").outline).toBe(2);
    });

    it("should not warn of a property a rule and its group both write", () => {
      expect(problems("@group { outline: 1; a { outline: 0; } }")).toEqual([]);
    });

    it("should give nothing from a group that stands too deep, and still make its rules", () => {
      const source = `${"@group { origin: 1 0; ".repeat(33)}a { }${" }".repeat(33)}`;

      expect(parseSheet(source).problems.map(problem => problem.code)).toEqual(["too-deep"]);
      expect(draw(source).position).toEqual({ x: 32, y: 0 });
      expect(parseSheet(source).outline.groups).toHaveLength(32);
    });

    it("should leave a place that the origins put beyond a float32 at its default, and tell", () => {
      const huge = `3${"0".repeat(38)}`;
      const source = `@group {\n  origin: ${huge} 0;\n  @group {\n    origin: ${huge} 0;\n    a { text-size: 5 5; }\n  }\n}`;

      expect(parseSheet(source).problems.map(problem => [problem.code, source.slice(problem.offset, problem.offset + problem.length), problem.message])).toEqual([
        ["non-finite-number", "{", "The origins around \"a\" put its position beyond what a 32-bit float holds. It was left at its default."],
        ["non-finite-number", "{", "The origins around \"a\" put its text-size beyond what a 32-bit float holds. It was left at its default."],
      ]);
      expect(draw(source)).toEqual({ ...PLAIN, group: "#2", textSize: { x: 1280, y: 5 } });
    });

    it("should refuse an origin too large for a float32", () => {
      expect(problems(`@group { origin: 4${"0".repeat(38)} 0; a { } }`)).toEqual([`non-finite-number:4${"0".repeat(38)}`]);
    });
  });

  describe("ids", () => {
    it("should give a rule without an id the id its name gives", () => {
      expect(parseSheet("title { }\nrow { }\nrow { }\nrow { }").document.textdraws.map(textdraw => textdraw.id)).toEqual(["title", "row", "row#2", "row#3"]);
    });

    it("should give a rule the id it writes", () => {
      expect(parseSheet("title { id: \"k1\"; }\nrow { id: \"\"; }").document.textdraws.map(textdraw => textdraw.id)).toEqual(["k1", ""]);
    });

    it("should pass over an id a rule above writes when it derives one", () => {
      expect(parseSheet("a { id: \"row\"; }\nrow { }\nb { id: \"row#3\"; }\nrow { }\nrow { }").document.textdraws.map(textdraw => textdraw.id)).toEqual(["row", "row#2", "row#3", "row#4", "row#5"]);
    });

    it("should not pass over an id a rule below writes", () => {
      expect(parseSheet("row { }\nb { id: \"row\"; }").document.textdraws.map(textdraw => textdraw.id)).toEqual(["row", "b"]);
    });

    it("should tell an id that a TextDraw above has, and give the rule the id its name gives", () => {
      const source = "a { id: \"x\"; }\nb { id: \"x\"; }";

      expect(parseSheet(source).document.textdraws.map(textdraw => textdraw.id)).toEqual(["x", "b"]);
      expect(parseSheet(source).problems).toEqual([{
        code: "duplicate-id",
        severity: ESeverity.ERROR,
        message: "A TextDraw above has the id \"x\". This one took the id its name gives, \"b\".",
        offset: 23,
        line: 2,
        column: 9,
        length: 3,
      }]);
    });

    it("should always give ids that differ, whatever was typed", () => {
      const source = "row { id: \"row#2\"; }\nrow { }\nrow { id: \"row\"; }\nrow { id: \"row\"; }\n{ }\n{ }\n\"\" { }";
      const ids = parseSheet(source).document.textdraws.map(textdraw => textdraw.id);

      expect(ids).toEqual(["row#2", "row", "row#3", "row#4", "", "#2", "#3"]);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("should take the last id a rule writes", () => {
      expect(draw("a { id: \"x\"; id: \"y\"; }").id).toBe("y");
    });

    it("should name a rule by a text as by a word", () => {
      expect(draw("\"my row\" { }")).toEqual(createTextDraw({ id: "my row", name: "my row" }));
    });
  });

  describe("recovery", () => {
    it("should make the TextDraw of a rule though every line in it has a problem", () => {
      const source = "title {\n  colour: red;\n  position: 4o;\n  text 5\n  'x';\n}\nnext { }";

      expect(parseSheet(source).document.textdraws).toEqual([createTextDraw({ id: "title", name: "title" }), createTextDraw({ id: "next", name: "next" })]);
      expect(problems(source)).toEqual(["unknown-property:colour", "invalid-number:4o", "wrong-value-count:4o", "expected-colon:text 5", "invalid-text:'x'", "invalid-statement:'x';"]);
    });

    it("should make the TextDraw of a rule whose name cannot be read, so that the ids below stay", () => {
      const ids = (source: string) => parseSheet(source).document.textdraws.map(textdraw => textdraw.id);

      expect(ids("row { }\n12 { }\nrow { }")).toEqual(["row", "12", "row#2"]);
      expect(ids("row { }\n{ }\nrow { }")).toEqual(["row", "", "row#2"]);
    });

    it("should use a text that is not closed up to the end of its line", () => {
      expect(draw("title {\n  text: \"Bank;\n  position: 320 120;\n}")).toEqual({ ...createTextDraw({ id: "title", name: "title" }), text: "Bank;", position: { x: 320, y: 120 } });
    });

    it("should keep a backslash that escapes nothing", () => {
      expect(rule(String.raw`text: "C:\Users";`).text).toBe("C:\\Users");
    });

    it("should hide one line behind a comment that is not closed, and no more", () => {
      const source = "a { }\n/* b { }\nc { }";

      expect(parseSheet(source).document.textdraws.map(textdraw => textdraw.name)).toEqual(["a", "c"]);
      expect(problems(source)).toEqual(["unterminated-comment:/*"]);
    });

    it("should keep the rules of a group whose at-word is mistyped, in the group", () => {
      const source = "@gruop g { origin: 5 5; a { } }";

      expect(draw(source).position).toEqual({ x: 5, y: 5 });
      expect(problems(source)).toEqual(["unknown-at-rule:@gruop"]);
    });

    it("should not let the rules below a group that is not closed take its place and its look", () => {
      const source = "@group menu {\n  origin: 320 150;\n  outline: 1;\n\n  resume { }\n\nfooter {\n  position: 10 430;\n}";

      expect(draw(source, 0)).toMatchObject({ name: "resume", position: { x: 320, y: 150 }, outline: 1 });
      expect(draw(source, 1)).toEqual({ ...createTextDraw({ id: "footer", name: "footer" }), position: { x: 10, y: 430 } });
    });

    it("should give the problems in the order they stand in the text", () => {
      const source = "$a: $b;\na {\n  colour: red;\n  position: 1 2 3 'x';\n  shadow: (1 / 0)\n";
      const offsets = parseSheet(source).problems.map(problem => problem.offset);

      expect(offsets).toEqual(offsets.toSorted((first, second) => first - second));
      expect(offsets.length).toBeGreaterThan(4);
    });

    it("should tell each problem with the line and the column it starts at", () => {
      const source = "\uFEFFa {\r\n\tcolour: red;\r\n  shadow: (1 / 0);\r}";

      expect(parseSheet(source).problems.map(problem => [problem.code, problem.offset, problem.line, problem.column, problem.length])).toEqual([
        ["unknown-property", 7, 2, 2, 6],
        ["non-finite-number", 31, 3, 11, 7],
      ]);
    });
  });

  describe("the outline", () => {
    /**
     * @description
     * A sheet with a name, two definitions, a group in a group and a rule outside them
     */
    const SOURCE = "@name \"Bank\";\n$gold: #F2C14E;\n$bad: ;\n\n@group panel {\n  origin: 200 140;\n  shadow: 1;\n\n  title {\n    position: 8 $pad;\n    colour: red;\n  }\n\n  @group {\n    origin: 8 26;\n    line { id: \"k\"; }\n  }\n}\n\nout { }\n";

    /**
     * @description
     * The sheet as it parses
     */
    const sheet: ISheet = parseSheet(SOURCE);

    /**
     * @description
     * Write a stretch of the sheet as it stands in the text
     *
     * @param range - The stretch
     * @param range.start - Where it starts
     * @param range.end - Where it ends
     * @returns Its characters
     */
    const text = (range: { readonly start: number; readonly end: number }) => SOURCE.slice(range.start, range.end);

    it("should have a rule for each TextDraw, in the order of the document", () => {
      expect(sheet.outline.rules.map(entry => entry.id)).toEqual(sheet.document.textdraws.map(textdraw => textdraw.id));
      expect(sheet.outline.rules.map(entry => entry.name)).toEqual(["title", "line", "out"]);
    });

    it("should tell where each rule, its name and its braces stand", () => {
      const [title, line, out] = sheet.outline.rules;

      expect(text(title ?? out ?? { start: 0, end: 0 })).toBe("title {\n    position: 8 $pad;\n    colour: red;\n  }");
      expect(text(title?.head ?? { start: 0, end: 0 })).toBe("title");
      expect(SOURCE.charAt(title?.open ?? 0)).toBe("{");
      expect(title?.closed).toBe(true);
      expect(text(line ?? { start: 0, end: 0 })).toBe("line { id: \"k\"; }");
      expect(text(out ?? { start: 0, end: 0 })).toBe("out { }");
    });

    it("should tell the group each rule stands in, and the offset that gives it", () => {
      expect(sheet.outline.rules.map(entry => [entry.group, entry.offset])).toEqual([[0, { x: 200, y: 140 }], [1, { x: 208, y: 166 }], [null, { x: 0, y: 0 }]]);
    });

    it("should tell the declarations of a rule, with what each value set", () => {
      const [position, colour] = sheet.outline.rules[0]?.declarations ?? [];

      expect(text(position ?? { start: 0, end: 0 })).toBe("position: 8 $pad;");
      expect(position?.property).toBe("position");
      expect(text(position?.name ?? { start: 0, end: 0 })).toBe("position");
      expect(position?.values.map(value => [text(value), value.kind, value.value])).toEqual([["8", "number", 8], ["$pad", "variable", null]]);
      expect(colour?.property).toBeNull();
      expect(colour?.values.map(value => [text(value), value.kind, value.value])).toEqual([["red", "word", null]]);
    });

    it("should tell a place as it is written, before the offset is added", () => {
      expect(sheet.document.textdraws[0]?.position.x).toBe(208);
      expect(sheet.outline.rules[0]?.declarations[0]?.values[0]?.value).toBe(8);
    });

    it("should have the groups in the order they are written, each with the group around it", () => {
      expect(sheet.outline.groups.map(group => [group.name, group.parent, group.origin, group.rules, group.closed])).toEqual([
        ["panel", null, { x: 200, y: 140 }, [0, 1], true],
        [null, 0, { x: 8, y: 26 }, [1], true],
      ]);
    });

    it("should tell where each group, its head and its brace stand, and its declarations", () => {
      const [panel, inner] = sheet.outline.groups;

      expect(text(panel ?? { start: 0, end: 0 })).toMatch(/^@group panel \{[\s\S]*\}$/);
      expect(text(panel?.head ?? { start: 0, end: 0 })).toBe("@group panel");
      expect(SOURCE.charAt(panel?.open ?? 0)).toBe("{");
      expect(panel?.declarations.map(declaration => [declaration.property, text(declaration)])).toEqual([["origin", "origin: 200 140;"], ["shadow", "shadow: 1;"]]);
      expect(text(inner?.head ?? { start: 0, end: 0 })).toBe("@group");
    });

    it("should have the definitions, each with what its name holds", () => {
      expect(sheet.outline.definitions.map(definition => [definition.name, text(definition), definition.holds, definition.value?.kind, definition.value?.value])).toEqual([
        ["$gold", "$gold: #F2C14E;", "color", "color", 0xF2C14EFF],
        ["$bad", "$bad: ;", null, undefined, undefined],
      ]);
      expect(text(sheet.outline.definitions[0]?.value ?? { start: 0, end: 0 })).toBe("#F2C14E");
    });

    it("should tell how a definition is written, and what it comes to", () => {
      const { definitions } = parseSheet("$a: (1 + 1);\n$b: $a;\n$c: red;\n$d: \"t\";\n$e: #12;").outline;

      expect(definitions.map(definition => [definition.holds, definition.value?.kind, definition.value?.value])).toEqual([
        ["number", "arithmetic", 2],
        ["number", "variable", 2],
        ["word", "word", "red"],
        ["text", "text", "t"],
        [null, "invalid", null],
      ]);
    });

    it("should tell where the name of the document stands", () => {
      expect(text(sheet.outline.name ?? { start: 0, end: 0 })).toBe("@name \"Bank\";");
      expect(text(sheet.outline.name?.value ?? { start: 0, end: 0 })).toBe("\"Bank\"");
      expect(parseSheet("@name;").outline.name).toEqual({ value: null, start: 0, end: 6 });
      expect(parseSheet("a { }").outline.name).toBeNull();
    });

    it("should tell that an id which was taken set nothing", () => {
      const { rules } = parseSheet("a { id: \"x\"; }\nb { id: \"x\"; shadow: 1; }").outline;

      expect(rules[0]?.declarations[0]?.values[0]?.value).toBe("x");
      expect(rules[1]?.declarations.map(declaration => declaration.values[0]?.value)).toEqual([null, 1]);
    });

    it("should tell so of every id a rule writes when the last of them was taken", () => {
      const { rules } = parseSheet("a { id: \"x\"; }\nb { id: \"y\"; id: \"x\"; }").outline;

      expect(rules[1]?.id).toBe("b");
      expect(rules[1]?.declarations.map(declaration => declaration.values[0]?.value)).toEqual([null, null]);
    });

    it("should tell that the values of a declaration that sets nothing set nothing", () => {
      const { rules } = parseSheet("a { origin: 1 2; position: 8 + 4 2; shadow: 1 2; }").outline;

      expect(rules[0]?.declarations.map(declaration => declaration.values.map(value => value.value))).toEqual([[null, null], [null, null, null], [1, null]]);
    });

    it("should tell a rule that is not closed, and where it was taken to end", () => {
      const [rule] = parseSheet("a {\n  shadow: 1;\n\nb { }").outline.rules;

      expect(rule).toMatchObject({ closed: false, start: 0, end: 16, open: 2 });
    });

    it("should tell a rule with no name where its brace stands, with an empty head", () => {
      expect(parseSheet("  { }").outline.rules[0]).toMatchObject({ name: "", head: { start: 2, end: 2 }, open: 2 });
    });
  });

  it("should read a sheet of as many TextDraws as a server holds", () => {
    const source = Array.from({ length: 2304 }, (_, index) => `row${index} {\n  text: "Row ${index}";\n  position: 320 ${index};\n  color: #FFFFFF;\n}\n`).join("\n");
    const { document, problems: found } = parseSheet(source);

    expect(document.textdraws).toHaveLength(2304);
    expect(document.textdraws[2303]).toMatchObject({ id: "row2303", text: "Row 2303", position: { x: 320, y: 2303 }, color: 0xFFFFFFFF });
    expect(found).toEqual([]);
  });

  it("should read 20,000 rules of one name, which takes too long when the id of each is looked for from the start", () => {
    const { document } = parseSheet("row { }\n".repeat(20000));

    expect(document.textdraws).toHaveLength(20000);
    expect(document.textdraws[19999]?.id).toBe("row#20000");
  });
});
