import { parseSheet } from "@satd/dsl";
import { EPieceKind, EScope, isVariableName } from "@satd/model";
import { describe, expect, it } from "vitest";
import { blankPartNames, unfoldSheet } from "../../src/index.ts";



/**
 * @description
 * Write a group that says what it is and has nothing in it, as an AI chat does
 *
 * @param name - What it is called
 * @param lines - What else it says
 * @returns The text
 */
const write = (name: string, lines: string = ""): string => `@group${name === "" ? "" : ` ${name}`} {\n  piece: button 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n  piece-settings: "text" "Buy" "corner" 0;\n${lines}}\n`;

/**
 * @description
 * Read the document of a text once all of it is written out
 *
 * @param text - The text
 * @returns The document
 */
function read(text: string) {
  const { document, problems } = parseSheet(unfoldSheet(text));

  expect(problems).toEqual([]);

  return document;
}

describe("unfoldSheet", () => {
  it("should write out what a group says it is, each part called after the group", () => {
    const { groups, textdraws } = read(write("buy"));

    expect(groups).toMatchObject([{ id: "buy", piece: { kind: EPieceKind.BUTTON } }]);
    expect(textdraws.map(({ name, part }) => [name, part])).toEqual([["buy_fill", "button_fill"], ["buy_label", "button_label"]]);
    expect(textdraws).toMatchObject([{ position: { x: 200, y: 140 }, group: "buy", scope: EScope.GLOBAL }, { text: "Buy", group: "buy", selectable: true }]);
  });

  it("should call the parts after what it is where the group has no name, and number them where others are called so", () => {
    expect(read(write("")).textdraws.map(({ name }) => name)).toEqual(["button_fill", "button_label"]);
    expect(read(`${write("buy")}\n${write("buy")}\n${write("buy")}`).textdraws.map(({ name }) => name)).toEqual(["buy_fill", "buy_label", "buy_fill_2", "buy_label_2", "buy_fill_3", "buy_label_3"]);
    expect(read(`buy_fill {\n  text: "a";\n}\n\n${write("buy")}`).textdraws.map(({ name }) => name)).toEqual(["buy_fill", "buy_fill_2", "buy_label_2"]);
  });

  it("should call the parts as the group says, which is no line of the text anymore then", () => {
    const text = unfoldSheet(write("buy", "  piece-names: \"shop_*_1\";\n"));

    expect(parseSheet(text).document.textdraws.map(({ name }) => name)).toEqual(["shop_fill_1", "shop_label_1"]);
    expect(text).not.toContain("piece-names");
    expect(parseSheet(text).problems).toEqual([]);
  });

  it("should have them for whom the group is, and leave out the parts that were taken out", () => {
    expect(read(write("buy", "  scope: player;\n")).textdraws.map(({ scope }) => scope)).toEqual([EScope.PLAYER, EScope.PLAYER]);
    expect(read(write("buy", "  piece-without: \"button_label\";\n")).textdraws.map(({ name }) => name)).toEqual(["buy_fill"]);
  });

  it("should place it from the origins around it, as anything else in a group is, and lay it out whatever is shared there", () => {
    const around = `@group shop {\n  origin: 50 20;\n  color: red;\n  font: 2;\n  shadow: 3;\n\n${write("buy", "  origin: 0 10;\n")}\n}\n`;
    const plain = read(write("buy").replace("200 140 80 24", "250 170 80 24"));

    expect(read(around).textdraws.map(textdraw => ({ ...textdraw }))).toEqual(plain.textdraws);
    expect(read(around).groups.at(-1)?.piece).toEqual(plain.groups[0]?.piece);
    expect(unfoldSheet(around)).toContain("  piece-place: 250 170 80 24;\n");
  });

  it("should write the place it works out where that is a sum from an origin, and leave it as it is written where there is none", () => {
    const sum = write("buy").replace("200 140 80 24", "$left (100 + 40) 80 24");

    expect(unfoldSheet(`$left: 200;\n${sum}`)).toContain("piece-place: $left (100 + 40) 80 24;");
    expect(unfoldSheet(`$left: 200;\n@group a { origin: 10 0; ${sum} }`)).toContain("piece-place: 210 140 80 24;");
  });

  it("should follow the palettes of the text", () => {
    const { palettes, textdraws } = read(`@palette Main {\n  $accent: #3D8BFFFF;\n}\n\n@group card {\n  piece: panel 1;\n  piece-place: 100 100 200 100;\n  piece-screen: 1920 1080;\n  piece-settings: "color" $accent "corner" 10;\n}\n`);

    expect(palettes).toHaveLength(1);
    expect(textdraws).toHaveLength(6);
    expect(textdraws.every(({ color, named }) => color === 0x3D8BFFFF && named?.color?.color === "accent")).toBe(true);
  });

  it("should stay as it is written in everything else, comments and blanks too", () => {
    const text = `// The shop\n@group shop { /* all of it */\n\n    title { text: "Shop"; } // what it is\n\n${write("buy")}}\n\nlast { text: "x"; }`;
    const unfolded = unfoldSheet(text);

    expect(unfolded.startsWith(text.slice(0, text.indexOf("\"corner\" 0;")))).toBe(true);
    expect(unfolded.endsWith("}\n}\n\nlast { text: \"x\"; }")).toBe(true);
  });

  it("should write into a group on one line, and into one that was never closed", () => {
    expect(read("@group buy { piece: button 1; piece-place: 200 140 80 24; piece-screen: 1920 1080; piece-names: \"b_*\"; }").textdraws.map(({ name }) => name)).toContain("b_label");
    expect(parseSheet(unfoldSheet("@group buy {\n  piece: button 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n")).document.textdraws.length).toBeGreaterThan(1);
  });

  it("should write what a group is before what else stands in it, which lies over that, and nothing where a part is there", () => {
    const group = (inside: string): string => `@group buy {\n  piece: panel 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n\n${inside}\n}\n`;

    for (const inside of ["  hello {\n    text: \"Hi\";\n    position: 210 145;\n  }", "  @group row {\n    hello {\n      text: \"Hi\";\n    }\n  }"]) {
      const names = read(group(inside)).textdraws.map(({ name }) => name);

      expect(names.length).toBeGreaterThan(1);
      expect(names.at(-1)).toBe("hello");
      expect(names.slice(0, -1).every(name => name.startsWith("buy_"))).toBe(true);
      expect(unfoldSheet(unfoldSheet(group(inside)))).toBe(unfoldSheet(group(inside)));
      expect(unfoldSheet(group(`  // Mine\n${inside}`))).toContain("}\n\n  // Mine\n");
      // On one line, with how the parts are called right before what else there is.
      expect(read(`@group buy { piece: panel 1; piece-place: 200 140 80 24; piece-screen: 1920 1080; piece-names: "x_*"; ${inside.trim()} }`).textdraws.map(({ name }) => name)).toEqual([...names.slice(0, -1).map(name => name.replace("buy_", "x_")), "hello"]);
    }

    for (const inside of ["  a {\n    part: \"panel_fill\";\n    text: \"b\";\n  }", "  @group row {\n    a {\n      part: \"panel_fill\";\n      text: \"b\";\n    }\n  }"]) {
      expect(unfoldSheet(group(inside))).toBe(group(inside));
    }
  });

  it("should stay in its group where that says what it is only behind what else stands in it", () => {
    for (const [hello, lines] of [["\n  hello {\n    text: \"Hi\";\n  }\n", "  piece: panel 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n  piece-names: \"x_*\";\n"], [" hello { text: \"Hi\"; } ", "piece: panel 1; piece-place: 200 140 80 24; piece-screen: 1920 1080; piece-names: \"x_*\"; "]] as const) {
      const whole = unfoldSheet(`@name "Shop";\n\n@palette Main {\n  $gold: #F2C14E;\n}\n\n@group card {${hello}${lines}}\n`);
      const { document, problems } = parseSheet(whole);
      const names = document.textdraws.map(({ name }) => name);

      expect(problems).toEqual([]);
      expect(whole.startsWith("@name \"Shop\";\n\n@palette Main {\n  $gold: #F2C14E;\n}\n\n@group card {")).toBe(true);
      expect(names.at(-1)).toBe("hello");
      expect(names.slice(0, -1).length).toBeGreaterThan(1);
      expect(names.slice(0, -1).every(name => name.startsWith("x_"))).toBe(true);
      expect(document.textdraws.every(({ group }) => group === "card")).toBe(true);
    }
  });

  it("should write out a panel around a button that has all of its parts", () => {
    const button = unfoldSheet("@group buy {\n  piece: button 1;\n  piece-place: 210 150 80 24;\n  piece-screen: 1920 1080;\n}\n").trimEnd().replaceAll("\n", "\n  ");
    const text = unfoldSheet(`@group card {\n  piece: panel 1;\n  piece-place: 200 140 180 90;\n  piece-screen: 1920 1080;\n\n  ${button}\n}\n`);
    const names = read(text).textdraws.map(({ group, name }) => [group, name.split("_")[0]].join(" "));

    expect([...new Set(names)]).toEqual(["card card", "buy buy"]);
    expect(unfoldSheet(text)).toBe(text);
  });

  it("should call the parts of a panel after it, and not as a button in it says of its own", () => {
    const { textdraws } = read("@group card {\n  piece: panel 1;\n  piece-place: 200 140 180 90;\n  piece-screen: 1920 1080;\n\n  @group buy {\n    piece: button 1;\n    piece-place: 210 150 80 24;\n    piece-screen: 1920 1080;\n    piece-names: \"shop_*\";\n  }\n}\n");

    expect([...new Set(textdraws.map(({ group, name }) => `${group} ${name.split("_")[0]}`))].toSorted()).toEqual(["buy shop", "card card"]);
    expect(new Set(textdraws.map(({ name }) => name)).size).toBe(textdraws.length);
  });

  it("should leave alone what does not say what it is, or not where", () => {
    for (const text of [
      "",
      "buy {\n  text: \"piece: button 1\";\n}\n",
      "@group buy {\n  piece: button 1;\n  piece-screen: 1920 1080;\n}\n",
      "@group buy {\n  piece: lamp 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n}\n",
    ]) {
      expect(unfoldSheet(text)).toBe(text);
    }
  });

  it("should write nothing into a text that is whole already", () => {
    const text = unfoldSheet(write("buy"));

    expect(unfoldSheet(text)).toBe(text);
  });

  it("should name thousands of the same in no time, and write out no more than a server and a player can have", () => {
    const text = "@group a{piece:panel 1;piece-place:0 0 99 99;piece-screen:640 448;}\n".repeat(3000);
    const begun = performance.now();
    const whole = unfoldSheet(text);

    expect(performance.now() - begun).toBeLessThan(5000);

    const { textdraws } = parseSheet(whole).document;

    expect(new Set(textdraws.map(({ name }) => name)).size).toBe(textdraws.length);
    expect(textdraws.length).toBeGreaterThan(4096);
    expect(textdraws.length).toBeLessThan(4200);
    // Also where all of them have the same few names.
    expect(unfoldSheet(text.replaceAll("piece:panel", "piece-names:\"x_*\";piece:panel")).split("part:").length).toBeLessThan(4200);
  }, 30_000);

  it("should call the parts what a variable can be called, whatever the group is called", () => {
    const name = (called: string, count: number = 1): Array<string> => read(write(JSON.stringify(called)).repeat(count)).textdraws.map(textdraw => textdraw.name);

    expect(name("Buy button")).toEqual(["Buy_button_fill", "Buy_button_label"]);
    expect(name("24/7 Café")).toEqual(["_24_7_Cafe_fill", "_24_7_Cafe_label"]);
    expect(name("a_rather_long_name_for_a_button", 2)).toEqual(["a_rather_long_name_for_a__fill", "a_rather_long_name_for_a__label", "a_rather_long_name_for__fill_2", "a_rather_long_name_for__label_2"]);
    expect([...name("Город"), ...name("?"), ...name("a_rather_long_name_for_a_button", 12)].every(isVariableName)).toBe(true);
  });

  it("should write only into the part of a text it is told, by what stands around that", () => {
    const button = "@group buy { piece: button 1; piece-place: 20 30 80 24; piece-screen: 1920 1080; piece-settings: \"color\" $gold; }";
    const before = `$gold: #F2C14E;\n${button}\n@group shop {\n  origin: 100 50;\n  `;
    const after = "\n}\n";
    const whole = unfoldSheet(`${before}${button}${after}`, { start: before.length, end: before.length + button.length });
    const { document } = parseSheet(whole);

    expect(whole.startsWith(before)).toBe(true);
    expect(whole.endsWith(after)).toBe(true);
    expect(document.textdraws.every(({ color, name }) => name.endsWith("label") || color === 0xF2C14EFF)).toBe(true);
    expect(document.textdraws.find(({ name }) => name === "buy_fill")?.position.x).toBeGreaterThan(120);
    expect(unfoldSheet(whole)).not.toBe(whole);
  });
});

describe("blankPartNames", () => {
  it("should leave a text the language knows all of, with everything in its place", () => {
    const text = "@group buy {\n  piece: button 1; piece-names: \"b_*\"; piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n  txt: 1;\n}\n";
    const plain = blankPartNames(text);

    expect(plain).toHaveLength(text.length);
    // That it has no parts yet is told of as well.
    expect(parseSheet(plain).problems).toMatchObject([{ code: "partless-piece", line: 2 }, { code: "unknown-property", line: 4, column: 3 }]);
  });
});
