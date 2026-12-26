import { describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { SHEET_MAX_LENGTH } from "../consts/sheet.const.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { isSheetShown } from "../panel/sheet.helper.ts";
import * as engines from "./engine.helper.ts";
import { isSheetFile, readSheetFile, showText } from "./open.helper.ts";



describe("a file of text", () => {
  it("should be told by its name", () => {
    expect(isSheetFile("hud.tds")).toBe(true);
    expect(isSheetFile("HUD.TDS")).toBe(true);
    expect(isSheetFile("hud.tds.json")).toBe(false);
  });

  it("should make a project that keeps the text as it is, with lines that end one way", async () => {
    const [error, project] = await readSheetFile({ name: "hud.tds", text: "// Mine\r\na { shadow: 1; }\r\n" });

    expect(error).toBeNull();
    expect(project?.document).toMatchObject({ name: "hud", textdraws: [{ id: "a", shadow: 1 }] });
    expect(project?.editor.sheet).toBe("// Mine\na { shadow: 1; }\n");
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
