import { describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { SHEET_MAX_LENGTH } from "../consts/sheet.const.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { isSheetShown } from "../panel/sheet.helper.ts";
import * as engines from "./engine.helper.ts";
import { isSheetFile, nameByText, readSheetFile, showText } from "./open.helper.ts";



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
