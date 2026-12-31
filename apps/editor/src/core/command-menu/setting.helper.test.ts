import type { TMenuControl } from "../types/menu.type.ts";

import { invariant } from "@eoussama/core";
import { EScope } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { describe, expect, it, vi } from "vitest";

import { useExportStore } from "../../state/export.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";
import { readTypedValue, toControlItem } from "./control.helper.ts";
import { CANVAS_CONTROLS, EDITOR_CONTROLS, PANEL_CONTROLS, SHARE_CONTROL, VIEW_CONTROLS } from "./setting.helper.ts";



vi.mock("../consts/scene.const.ts", async original => ({
  ...await original<typeof import("../consts/scene.const.ts")>(),
  SCENES: (await import("../../test/scenes.ts")).TEST_SCENES,
}));

const CONTROLS: ReadonlyArray<TMenuControl> = [...Object.values(VIEW_CONTROLS), ...Object.values(CANVAS_CONTROLS).flat(), ...Object.values(EDITOR_CONTROLS).flat(), ...Object.values(PANEL_CONTROLS), SHARE_CONTROL];

/**
 * @description
 * Set a setting to what is typed after its name
 *
 * @param id - Where the setting is kept
 * @param text - What is typed
 */
function set(id: string, text: string): void {
  const control = CONTROLS.find(other => other.id === `setting:${id}`);
  const [item] = control === undefined ? [] : readTypedValue(control, text);

  invariant(item, `${text} is no value of ${id}`);
  item.run?.();
}

/**
 * @description
 * Tell what a setting is said to be
 *
 * @param id - Where the setting is kept
 * @returns What its row says
 */
function say(id: string): string | boolean | null | undefined {
  const control = CONTROLS.find(other => other.id === `setting:${id}`);

  invariant(control, `No control sets ${id}`);

  const { active, value } = toControlItem(control);

  return active === undefined ? value : active;
}

describe("the settings in the command menu", () => {
  it("should say what each is", () => {
    expect(say("canvas.nudge")).toBe("1 unit");
    expect(say("canvas.bigNudge")).toBe("10 units");
    expect(say("canvas.snapThreshold")).toBe("6 px");
    expect(say("canvas.alignTo")).toBe("Selection");
    expect(say("editor.screen")).toBe("1920 × 1080");
    expect(say("editor.server")).toBe("open.mp");
    expect(say("editor.background")).toBe("Black");
    expect(say("editor.scope")).toBe("Global");
    expect(say("editor.confirmations.deleteProject")).toBe(true);
    expect(say("view.grid")).toBe(false);
    expect(say("panels.side.width")).toBe("264 px");
    expect(say("halves.share")).toBe("50%");
  });

  it("should change how the canvas behaves", () => {
    set("canvas.nudge", "2.5");
    set("canvas.snapThreshold", "500");
    set("canvas.round", "off");
    set("canvas.rulerUnit", "pixels");
    set("canvas.snapTargets.grid", "off");

    expect(useSettingsStore.getState().settings.canvas).toMatchObject({ nudge: 2.5, snapThreshold: 32, round: false, rulerUnit: ERulerUnit.PIXELS, snapTargets: { [ESnapTarget.GRID]: false, [ESnapTarget.SCREEN]: true } });
  });

  it("should share the side panel between the properties and the layers, with both open", () => {
    useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS });
    set("halves.share", "30");

    expect(useSettingsStore.getState().settings.halves).toEqual({ share: 0.3, collapsed: null });
  });

  it("should change what new things start with, and what is asked first", () => {
    set("editor.screen", "1280x720");
    set("editor.server", "samp");
    set("editor.background", "desert base");
    set("editor.scope", "per-player");
    set("editor.showIgnored", "on");
    set("editor.confirmations.leaveFile", "off");

    expect(useSettingsStore.getState().settings.editor).toMatchObject({ screen: { width: 1280, height: 720 }, server: EPawnTarget.SAMP, background: { kind: EBackground.PICTURE, scene: "base" }, scope: EScope.PLAYER, showIgnored: true, confirmations: { leaveFile: false, deleteProject: true } });
  });

  it("should change what new projects are laid over and for which server, back as well, and nothing of the one that is open", () => {
    set("editor.server", "SA-MP");
    set("editor.background", "Desert");

    expect(say("editor.background")).toBe("Desert");
    expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.OPEN_MP);
    expect(useViewStore.getState().background).toEqual(DEFAULT_BACKGROUND);

    set("editor.server", "open.mp");
    set("editor.background", "black");

    expect(useSettingsStore.getState().settings.editor).toMatchObject({ server: EPawnTarget.OPEN_MP, background: DEFAULT_BACKGROUND });

    set("editor.background-color", "#3F6B4F80");

    // A screen hides all of what lies behind it.
    expect(useSettingsStore.getState().settings.editor.background).toEqual({ kind: EBackground.COLOR, color: 0x3F6B4FFF });
    expect(say("editor.background")).toBe("Color");
  });

  it("should change the options of the view, which are the ones in use", () => {
    set("view.grid", "on");
    set("view.gridSize", "16");
    set("view.rulers", "on");
    set("view.snapping", "off");

    expect(useViewStore.getState().options).toMatchObject({ grid: true, gridSize: 16, rulers: true, snapping: false });
    expect(useSettingsStore.getState().settings.view).toMatchObject({ grid: true, gridSize: 16 });
  });

  it("should make a panel as wide as is typed, within what it can be, and show a tab of the text panel", () => {
    set("panels.sheet.width", "300");
    set("panels.side.width", "9000");
    set("editor.sheetTab", "pawn");

    expect(useSettingsStore.getState().settings.panels[EPanel.SHEET].width).toBe(300);
    expect(useSettingsStore.getState().settings.panels[EPanel.SIDE].width).toBe(480);
    expect(useSettingsStore.getState().settings.panels[EPanel.SHEET].collapsed).toBe(false);
    expect(useSettingsStore.getState().settings.editor.sheetTab).toBe(ESheetTab.PAWN);
    expect(useSheetStore.getState().asked).toBeNull();

    // The text is there to be typed in.
    set("editor.sheetTab", "text");

    expect(useSheetStore.getState().asked).toBe("");
  });

  it("should say why there is no game view to switch to", () => {
    expect(toControlItem(VIEW_CONTROLS.outline)).toMatchObject({ value: "Outline", problem: "The game view needs your game files" });
  });
});
