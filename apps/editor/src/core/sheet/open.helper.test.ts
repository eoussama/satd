import { describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { makePrefab } from "../../test/prefabs.ts";
import { SHEET_MAX_LENGTH } from "../consts/sheet.const.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { isSheetShown } from "../panel/sheet.helper.ts";
import { serializePrefabs } from "../prefab/file.helper.ts";
import * as engines from "./engine.helper.ts";
import { isSheetFile, nameByText, readSheetFile, showText, takeSheetText } from "./open.helper.ts";



describe("a file of text", () => {
  it("should be told by its name", () => {
    expect(isSheetFile("hud.tds")).toBe(true);
    expect(isSheetFile("HUD.TDS")).toBe(true);
    expect(isSheetFile("hud.tds.json")).toBe(false);
  });

  it("should be told by what it holds when it is called .txt, as a chat calls a long message", async () => {
    const name = async (called: string, text: string): Promise<string> => (await nameByText(new File([text], called))).name;

    expect(await name("message.txt", "Here it is.\n```\nTextDraw1 { text: \"a\"; }\n```")).toBe("message.tds");
    expect(await name("Hud.tds.TXT", "a { font: 2; }")).toBe("Hud.tds");
    expect(await name("hud.txt", "// a { text: }\nhud = TextDrawCreate(1.0, 2.0, \"a\");")).toBe("hud.txt");
    expect(await name("notes.txt", "Buy milk")).toBe("notes.txt");
    expect(await name("hud.pwn", "a { text: \"a\"; }")).toBe("hud.pwn");
  });

  it("should go by the check of a text that is pasted, for what only looks like one and for code beside one", async () => {
    const name = async (text: string): Promise<string> => (await nameByText(new File([text], "message.txt"))).name;

    expect(await name("main {\n  font: 12px serif;\n}\n.card { position: relative; margin: 0; }")).toBe("message.txt");
    expect(await name("interface Card { text: string; position: number; }")).toBe("message.txt");
    expect(await name("// As TextDrawCreate(1.0, 2.0, \"a\") would make it\na { text: \"a\"; }")).toBe("message.tds");
    expect(await name("```\na { text: \"a\"; }\n```\n```\na = TextDrawCreate(1.0, 2.0, \"a\");\n```")).toBe("message.txt");
  });

  it("should be taken for a screen when what reads one could not be loaded, for that to be said", async () => {
    vi.spyOn(engines, "loadEngine").mockResolvedValue(null);

    expect((await nameByText(new File(["a { text: \"a\"; }"], "message.txt"))).name).toBe("message.tds");
    expect((await nameByText(new File(["Buy milk"], "message.txt"))).name).toBe("message.txt");
    expect((await nameByText(new File([serializePrefabs([makePrefab()])], "message.txt"))).name).toBe("message.tdp");
    expect((await nameByText(new File([serializePrefabs([makePrefab()])], "Card.tdp.txt"))).name).toBe("Card.tdp");
    vi.restoreAllMocks();
  });

  it("should be left as it is under .txt when it cannot be read or is too large to be one", async () => {
    const broken = Object.assign(new File(["a { font: 2; }"], "a.txt"), { arrayBuffer: async () => Promise.reject(new Error("gone")) });
    const large = Object.defineProperty(new File(["a { font: 2; }"], "b.txt"), "size", { value: SHEET_MAX_LENGTH + 1 });

    expect(await nameByText(broken)).toBe(broken);
    expect(await nameByText(large)).toBe(large);
  });

  it("should make a project that keeps the text as it is, with lines that end one way", async () => {
    const [error, project] = await readSheetFile({ name: "hud.tds", text: "// Mine\r\na { shadow: 1; }\r\n" });

    expect(error).toBeNull();
    expect(project?.document).toMatchObject({ name: "hud", textdraws: [{ id: "a", shadow: 1 }] });
    expect(project?.editor.sheet).toBe("// Mine\na { shadow: 1; }\n");
  });

  it("should be read as what is meant where a page, a chat or a Mac put other characters, in the text and in the name of the file", async () => {
    const [, project] = await readSheetFile({ name: "e\u0301cran\u00A01.tds", text: "a\u00A0{\u200B\n\u00A0 text: \u201CIt\u2019s\u201D\uFF1B\n}\nb { text: \"a\\u{A0}b\"; }" });

    expect(project?.document.name).toBe("\u00E9cran 1");
    expect(project?.document.textdraws.map(textdraw => textdraw.text)).toEqual(["It's", "a\u00A0b"]);
    expect(project?.editor.sheet).toBe("a {\n  text: \"It's\";\n}\nb { text: \"a\\u{A0}b\"; }");
  });

  it("should have all of what comes ready-made, where the text only says what it is as that of an AI chat does", async () => {
    const [, project] = await readSheetFile({ name: "shop.tds", text: "@group buy {\n  piece: button 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n}\n" });

    expect(project?.document.groups).toMatchObject([{ name: "buy", piece: { kind: "button" } }]);
    expect(project?.document.textdraws.map(({ name }) => name)).toContain("buy_label");
    expect(project?.editor.sheet).toContain("buy_label {");
  });

  it("should call the document what the text calls it", async () => {
    expect((await readSheetFile({ name: "hud.tds", text: "@name \"Bank\";" }))[1]?.document.name).toBe("Bank");
  });

  it("should be taken with what is wrong in it, and refused when nothing in it can be read", async () => {
    expect((await readSheetFile({ name: "hud.tds", text: "a { shadow: x; }" }))[1]?.document.textdraws).toHaveLength(1);
    expect((await readSheetFile({ name: "hud.tds", text: "PNG!!" }))[0]?.message).toBe("There is no TextDraw in it that can be read.");
    expect((await readSheetFile({ name: "hud.tds", text: " ".repeat(SHEET_MAX_LENGTH + 1) }))[0]?.message).toContain("too large");
    expect((await readSheetFile({ name: "hud.tds", text: "" }))[1]?.document.textdraws).toEqual([]);
  });

  it("should be refused when it is no text, though something in it looks like a TextDraw", async () => {
    expect((await readSheetFile({ name: "hud.tds", text: "PNG\0a { }" }))[0]?.message).toBe("It holds no text.");
  });

  it("should be refused for what it is when what reads it could not be loaded", async () => {
    vi.spyOn(engines, "loadEngine").mockResolvedValue(null);

    expect((await readSheetFile({ name: "hud.tds", text: "a { }" }))[0]?.message).toBe("What reads it could not be loaded.");
    vi.restoreAllMocks();
  });

  it("should be shown in its panel", () => {
    showText();
    showText();

    expect(useSettingsStore.getState().settings.panels.sheet.collapsed).toBe(false);
  });

  it("should be shown in place of the Pawn code", () => {
    useSettingsStore.getState().setEditor({ sheetTab: ESheetTab.PAWN });
    showText();

    expect(isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT)).toBe(true);
  });
});

describe("a text that was copied", () => {
  /**
   * @description
   * Read the TextDraws of a text that was copied
   *
   * @param text - The text
   * @returns Whether it was taken, and what each TextDraw is called and where it is
   */
  async function read(text: string): Promise<readonly [isTaken: boolean, ReadonlyArray<string>]> {
    const found: Array<string> = [];
    const isTaken = await takeSheetText(text, ({ textdraws }) => found.push(...textdraws.map(({ name, position }) => `${name} ${position.x} ${position.y}`)));

    return [isTaken, found];
  }

  it("should give the TextDraws it has, those of a group too, and of a text with a word in it that is no property", async () => {
    expect(await read("@group shop { origin: 200 100; buy { position: 10 20; } }")).toEqual([true, ["buy 210 120"]]);
    expect(await read("Here is your title:\n\na { text: \"Hi\"; position: 10 20; colour: red; }")).toEqual([true, ["a 10 20"]]);
  });

  it("should give what comes ready-made by itself, as an AI chat answers with one button", async () => {
    const [isTaken, found] = await read("@group buy { piece: button 1; piece-place: 240 300 90 26; piece-screen: 1920 1080; piece-settings: \"text\" \"Buy\" \"corner\" 0; }") as readonly [boolean, ReadonlyArray<string>];

    expect(isTaken).toBe(true);
    expect(found.map(one => one.split(" ")[0])).toEqual(["buy_fill", "buy_label"]);
  });

  it("should give the palettes of a text that has nothing else, with what can be read of them", async () => {
    const take = async (text: string): Promise<unknown> => {
      const found: Array<unknown> = [];
      const isTaken = await takeSheetText(text, ({ isPartial, palettes, textdraws }) => found.push(textdraws.length, isPartial, ...palettes.map(({ colors, name }) => [name, ...colors.map(color => color.name)])));

      return [isTaken, ...found];
    };

    expect(await take("@palette \"Los Santos\" { $gold: #F2C14E; $ink: #10141F; }\n@palette Shop { }\n")).toEqual([true, 0, false, ["Los Santos", "gold", "ink"], ["Shop"]]);
    expect(await take("Here you are:\n\n```\n@palette Bank {\n  $gold: #F2C14E;\n  $ink: #12;\n}\n```")).toEqual([true, 0, true, ["Bank", "gold"]]);
    expect(await take("@palette Bank { $ink: #12; }")).toEqual([false]);
    expect(await take("write to me@palette.example")).toEqual([false]);
    expect(await take("@palette Bank { $gold: red; }\na { text: \"Hi\"; position: 1 2; }")).toEqual([true, 1, false, ["Bank", "gold"]]);
  });

  it.each([
    ["a style sheet", "main {\n  display: flex;\n  font: 12px serif;\n}\n.card { position: relative; margin: 0; }"],
    ["a class", "class Card {\n  render() { return 1; }\n}\nif (isOpen) { close(); } else { open(); }"],
    ["a type", "interface Card { text: string; position: number; }"],
    ["a value with a text and a position", "const card = {\n  text: \"Hi\",\n  position: { x: 1, y: 2 },\n};"],
    ["Pawn code that creates none", "public OnGameModeInit()\n{\n  return 1;\n}\nstock Greet(playerid) {\n  SendClientMessage(playerid, -1, \"Hi\");\n}"],
    ["a name of which nothing is said", "a { }"],
  ])("should give none for %s, which has names with braces after them too", async (_, text) => {
    expect(await read(text)).toEqual([false, []]);
  });
});
