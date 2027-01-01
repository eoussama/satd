import type { ISettings } from "../types/settings.type.ts";

import { EHudClient } from "@satd/hud";
import { createDocument, EScope } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { HALF_DEFAULT_SHARE, PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH } from "../consts/panel.const.ts";
import { SCENES } from "../consts/scene.const.ts";
import { DEFAULT_SCREEN, SCREEN_MAX, SCREEN_MIN } from "../consts/screen.const.ts";
import { DEFAULT_CANVAS_SETTINGS, DEFAULT_EDITOR_SETTINGS, DEFAULT_SETTINGS, SNAP_THRESHOLD_MAX, SNAP_THRESHOLD_MIN, STEP_MAX, STEP_MIN } from "../consts/settings.const.ts";
import { DEFAULT_VIEW_OPTIONS, GRID_SIZE_MAX, GRID_SIZE_MIN } from "../consts/view.const.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";
import { createProject, serializeProject } from "../project/project.helper.ts";
import {
  changeCanvas,
  changeEditor,
  changeHalves,
  changeHud,
  changeShortcuts,
  clampPanelWidth,
  clampShare,
  clampSnapThreshold,
  clampStep,
  keepViewOptions,
  parseSettings,
  readSettings,
  resizePanel,
  serializeSettings,
  togglePanel,
  toSettingsRecord,
} from "./settings.helper.ts";



/**
 * @description
 * A picture of San Andreas the editor comes with, or null for a version it was taken out of
 */
const SCENE = SCENES[0]?.name ?? null;

/**
 * @description
 * Settings in which nothing is as it comes, as the browser keeps them
 */
const KEPT = {
  version: 1,
  panels: {
    sheet: { width: 700, collapsed: false },
    side: { width: 320, collapsed: true },
  },
  halves: { share: 0.3, collapsed: "layers" },
  view: { grid: true, rulers: false, guides: true, snapping: false, outline: false, gridSize: 16 },
  canvas: {
    snapThreshold: 12,
    snapTargets: { guides: false, grid: false, screen: true, textdraws: false },
    nudge: 0.5,
    bigNudge: 8,
    round: false,
    roundStep: 0.25,
    alignTo: "screen",
    rulerUnit: "pixels",
    wheel: "zoom",
  },
  editor: {
    language: "de",
    theme: "light",
    screen: { width: 1024, height: 768 },
    server: "samp",
    background: { kind: EBackground.PICTURE, color: 0x3F6B4FFF, ...SCENE === null ? {} : { scene: SCENE } },
    scope: 1,
    showIgnored: true,
    sheetTab: "pawn",
    confirmations: { deleteProject: true, leaveFile: false, resetSettings: false },
  },
  hud: {
    parts: { map: true, health: false, money: true, weapon: false, clock: false, stars: true, chat: true, kills: false },
    client: "dl",
    chatLines: 15,
    typing: true,
  },
  shortcuts: { version: 1, overrides: { "edit.undo": ["mod+u", "alt+backspace"], "edit.redo": [] } },
};

/**
 * @description
 * The same settings as the editor holds them, with each shortcut read
 */
const HELD: ISettings = {
  ...KEPT,
  version: 1,
  halves: { ...KEPT.halves, collapsed: EHalf.LAYERS },
  canvas: { ...KEPT.canvas, alignTo: EAlignTarget.SCREEN, rulerUnit: ERulerUnit.PIXELS, wheel: EWheelAction.ZOOM },
  editor: { ...KEPT.editor, language: "de", theme: ETheme.LIGHT, server: EPawnTarget.SAMP, scope: EScope.PLAYER, sheetTab: ESheetTab.PAWN },
  hud: { ...KEPT.hud, client: EHudClient.DL },
  shortcuts: {
    "edit.undo": [{ mod: true, alt: false, shift: false, key: "u" }, { mod: false, alt: true, shift: false, key: "backspace" }],
    "edit.redo": [],
  },
};



describe("the settings", () => {
  describe("the width of a panel", () => {
    it("should keep a width a panel can have", () => {
      expect(clampPanelWidth(300)).toBe(300);
    });

    it("should stop at the narrowest and the widest a panel can be", () => {
      expect(clampPanelWidth(10)).toBe(PANEL_MIN_WIDTH);
      expect(clampPanelWidth(-50)).toBe(PANEL_MIN_WIDTH);
      expect(clampPanelWidth(5000)).toBe(PANEL_MAX_WIDTH);
    });

    it("should round to a whole pixel", () => {
      expect(clampPanelWidth(300.4)).toBe(300);
      expect(clampPanelWidth(300.5)).toBe(301);
    });
  });

  describe("the distance things snap from", () => {
    it("should keep a whole number of pixels within its limits", () => {
      expect(clampSnapThreshold(8)).toBe(8);
      expect(clampSnapThreshold(7.6)).toBe(8);
    });

    it("should stop at the least and the greatest distance", () => {
      expect(clampSnapThreshold(0)).toBe(SNAP_THRESHOLD_MIN);
      expect(clampSnapThreshold(-4)).toBe(SNAP_THRESHOLD_MIN);
      expect(clampSnapThreshold(500)).toBe(SNAP_THRESHOLD_MAX);
      expect(clampSnapThreshold(Number.NaN)).toBe(SNAP_THRESHOLD_MIN);
    });
  });

  describe("a step", () => {
    it("should keep hundredths of a unit within its limits", () => {
      expect(clampStep(0.25)).toBe(0.25);
      expect(clampStep(0.126)).toBe(0.13);
      expect(clampStep(10)).toBe(10);
    });

    it("should stop at the smallest and the largest step", () => {
      expect(clampStep(0)).toBe(STEP_MIN);
      expect(clampStep(-1)).toBe(STEP_MIN);
      expect(clampStep(0.001)).toBe(STEP_MIN);
      expect(clampStep(1e6)).toBe(STEP_MAX);
      expect(clampStep(Number.NaN)).toBe(STEP_MIN);
    });
  });

  describe("reading", () => {
    it("should read settings as they were kept", () => {
      expect(readSettings(JSON.parse(JSON.stringify(KEPT)))).toEqual(HELD);
    });

    it("should give the defaults for what is not settings at all", () => {
      expect(readSettings(null)).toBe(DEFAULT_SETTINGS);
      expect(readSettings(undefined)).toBe(DEFAULT_SETTINGS);
      expect(readSettings("settings")).toBe(DEFAULT_SETTINGS);
      expect(readSettings(12)).toBe(DEFAULT_SETTINGS);
      expect(readSettings([1, 2])).toBe(DEFAULT_SETTINGS);
    });

    it("should give the defaults for settings in another version", () => {
      const panels = { side: { width: 320, collapsed: true } };

      expect(readSettings({ version: 0, panels })).toBe(DEFAULT_SETTINGS);
      expect(readSettings({ version: 2, panels })).toBe(DEFAULT_SETTINGS);
      expect(readSettings({ version: "1", panels })).toBe(DEFAULT_SETTINGS);
      expect(readSettings({ panels })).toBe(DEFAULT_SETTINGS);
    });

    it("should give a panel that is missing its defaults, and keep the other", () => {
      const settings = readSettings({ version: 1, panels: { side: { width: 400, collapsed: true } } });

      expect(settings.panels.sheet).toEqual(DEFAULT_SETTINGS.panels.sheet);
      expect(settings.panels.side).toEqual({ width: 400, collapsed: true });
    });

    it("should give every panel its defaults when there are no panels", () => {
      expect(readSettings({ version: 1 })).toEqual(DEFAULT_SETTINGS);
      expect(readSettings({ version: 1, panels: "none" })).toEqual(DEFAULT_SETTINGS);
      expect(readSettings({ version: 1, panels: { sheet: null, side: 4 }, halves: "even" })).toEqual(DEFAULT_SETTINGS);
    });

    it("should give a setting that is not what the format expects its default, and keep the others", () => {
      const settings = readSettings({
        version: 1,
        panels: {
          sheet: { width: 300, collapsed: "yes" },
          side: { width: "wide", collapsed: true },
        },
        halves: { share: "most", collapsed: "properties" },
      });

      expect(settings.panels.sheet).toEqual({ width: 300, collapsed: true });
      expect(settings.panels.side).toEqual({ width: PANEL_DEFAULT_WIDTH, collapsed: true });
      expect(settings.halves).toEqual({ share: HALF_DEFAULT_SHARE, collapsed: EHalf.PROPERTIES });
      expect(readSettings({ version: 1, panels: { side: {} }, halves: { share: 0.2, collapsed: "both" } }).halves).toEqual({ share: 0.2, collapsed: null });
    });

    it("should bring a width back within what a panel can be, and a share within the whole", () => {
      const read = (width: number, share: number): ISettings => readSettings({ version: 1, panels: { side: { width, collapsed: false } }, halves: { share, collapsed: null } });

      expect(read(4, -2)).toMatchObject({ panels: { side: { width: PANEL_MIN_WIDTH } }, halves: { share: 0 } });
      expect(read(1e9, 40)).toMatchObject({ panels: { side: { width: PANEL_MAX_WIDTH } }, halves: { share: 1 } });
    });

    it("should give a number that is none at all its default", () => {
      const settings = readSettings({ version: 1, panels: { side: { width: Number.NaN, collapsed: true } }, halves: { share: Number.POSITIVE_INFINITY, collapsed: null } });

      expect(settings.panels.side).toEqual({ width: PANEL_DEFAULT_WIDTH, collapsed: true });
      expect(settings.halves.share).toBe(HALF_DEFAULT_SHARE);
    });

    it("should leave out what the format does not have", () => {
      const settings = readSettings({
        version: 1,
        theme: "light",
        panels: {
          side: { width: 300, collapsed: false, pinned: true },
          assets: { width: 300, collapsed: false },
        },
        halves: { share: 0.4, collapsed: null, order: "up" },
      });

      expect(settings).toEqual({
        ...DEFAULT_SETTINGS,
        panels: {
          ...DEFAULT_SETTINGS.panels,
          side: { width: 300, collapsed: false },
        },
        halves: { share: 0.4, collapsed: null },
      });
    });

    describe("settings kept while the layers and the properties were a panel each", () => {
      /**
       * @description
       * Read settings of an older build, in which each panel was left some way
       *
       * @param layers - Whether the layers were closed
       * @param properties - Whether the properties were
       * @returns The settings
       */
      function readOlder(layers: boolean, properties: boolean): ISettings {
        return readSettings({
          version: 1,
          panels: {
            layers: { width: 320, collapsed: layers },
            sheet: { width: 700, collapsed: true },
            properties: { width: 410, collapsed: properties },
          },
        });
      }

      it("should have both halves open, shared evenly, for who had both panels open, as wide as the properties were", () => {
        const settings = readOlder(false, false);

        expect(settings.panels).toEqual({ sheet: { width: 700, collapsed: true }, side: { width: 410, collapsed: false } });
        expect(settings.halves).toEqual({ share: HALF_DEFAULT_SHARE, collapsed: null });
      });

      it("should have the layers collapsed for who had closed them", () => {
        const settings = readOlder(true, false);

        expect(settings.panels.side).toEqual({ width: 410, collapsed: false });
        expect(settings.halves.collapsed).toBe(EHalf.LAYERS);
      });

      it("should have the properties collapsed for who had closed them", () => {
        const settings = readOlder(false, true);

        expect(settings.panels.side).toEqual({ width: 410, collapsed: false });
        expect(settings.halves.collapsed).toBe(EHalf.PROPERTIES);
      });

      it("should have the side panel closed for who had closed both, and both halves open in it", () => {
        const settings = readOlder(true, true);

        expect(settings.panels.side).toEqual({ width: 410, collapsed: true });
        expect(settings.halves.collapsed).toBeNull();
      });

      it("should give what is not what the format expects its default, and take nothing more of it once it is kept anew", () => {
        const settings = readSettings({ version: 1, panels: { layers: { collapsed: true }, properties: null } });

        expect(settings.panels.side).toEqual({ width: PANEL_DEFAULT_WIDTH, collapsed: false });
        expect(settings.halves.collapsed).toBe(EHalf.LAYERS);
        expect(readSettings(toSettingsRecord(settings))).toEqual(settings);
        expect(toSettingsRecord(settings)).toMatchObject({ panels: { side: {} } });
        expect(Object.keys(settings.panels)).toEqual(["sheet", "side"]);
      });
    });

    it("should give settings kept before there was more than panels their defaults, and keep the panels", () => {
      const settings = readSettings({ version: 1, panels: { properties: { width: 210, collapsed: false } } });

      expect(settings.panels.side).toEqual({ width: 210, collapsed: false });
      expect(settings.view).toEqual(DEFAULT_VIEW_OPTIONS);
      expect(settings.canvas).toEqual(DEFAULT_CANVAS_SETTINGS);
      expect(settings.editor).toEqual(DEFAULT_EDITOR_SETTINGS);
      expect(settings.shortcuts).toEqual({});
    });

    it("should give a default screen that is not a width and a height in numbers the default", () => {
      const read = (screen: unknown): unknown => readSettings({ version: 1, editor: { screen } }).editor.screen;

      expect(read("1920x1080")).toEqual(DEFAULT_SCREEN);
      expect(read({ width: 1024 })).toEqual(DEFAULT_SCREEN);
      expect(read({ width: "1024", height: 768 })).toEqual(DEFAULT_SCREEN);
      expect(read({ width: Number.NaN, height: 768 })).toEqual(DEFAULT_SCREEN);
      expect(read({ width: 1024, height: Number.POSITIVE_INFINITY })).toEqual(DEFAULT_SCREEN);
    });

    it("should bring a default screen back to whole pixels within what a screen can be", () => {
      expect(readSettings({ version: 1, editor: { screen: { width: 1023.6, height: 2 } } }).editor.screen).toEqual({ width: 1024, height: SCREEN_MIN.height });
      expect(readSettings({ version: 1, editor: { screen: { width: 1e9, height: 1080 } } }).editor.screen).toEqual({ width: SCREEN_MAX.width, height: 1080 });
    });

    it("should read each setting of the editor by itself, and give one that is not what the format expects its default", () => {
      const settings = readSettings({ version: 1, editor: { theme: "solarized", scope: 7, showIgnored: "yes", sheetTab: "code", confirmations: { deleteProject: true, leaveFile: "no", other: true } } });

      expect(settings.editor).toEqual({
        language: null,
        theme: DEFAULT_EDITOR_SETTINGS.theme,
        screen: DEFAULT_SCREEN,
        server: EPawnTarget.OPEN_MP,
        background: DEFAULT_BACKGROUND,
        scope: DEFAULT_EDITOR_SETTINGS.scope,
        showIgnored: DEFAULT_EDITOR_SETTINGS.showIgnored,
        sheetTab: DEFAULT_EDITOR_SETTINGS.sheetTab,
        confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, deleteProject: true },
      });
    });

    it("should go by the system for settings kept before the theme could be chosen", () => {
      expect(readSettings({ version: 1, editor: { scope: 1 } }).editor.theme).toBe(ETheme.AUTO);
    });

    it("should start new projects for open.mp and over black for settings kept before that could be chosen, and where they say something else than can be", () => {
      const read = (editor: object): unknown => {
        const { background, server } = readSettings({ version: 1, editor }).editor;

        return [server, background];
      };

      expect(read({ scope: 1 })).toEqual([EPawnTarget.OPEN_MP, DEFAULT_BACKGROUND]);
      expect(read({ server: "samp", background: { kind: "checkerboard", color: 0x3F6B4FFF } })).toEqual([EPawnTarget.SAMP, { kind: "checkerboard", color: 0x3F6B4FFF }]);
      expect(read({ server: "mta", background: { kind: "video", color: 0x3F6B4FFF } })).toEqual([EPawnTarget.OPEN_MP, DEFAULT_BACKGROUND]);
      expect(read({ server: 1, background: "white" })).toEqual([EPawnTarget.OPEN_MP, DEFAULT_BACKGROUND]);
      expect(read({ server: null, background: { kind: "color", color: "red" } })).toEqual([EPawnTarget.OPEN_MP, DEFAULT_BACKGROUND]);
    });

    it("should start new projects over the picture that is said where there is one, over the user's own where none is named, and over black for one this version does not have", () => {
      const read = (scene?: string): unknown => readSettings({ version: 1, editor: { background: { kind: "picture", color: 0x3F6B4FFF, scene } } }).editor.background;

      SCENES.forEach(({ name }) => expect(read(name)).toEqual({ kind: "picture", color: 0x3F6B4FFF, scene: name }));
      expect(read()).toEqual({ kind: "picture", color: 0x3F6B4FFF });
      expect(read("vice-city")).toEqual({ kind: "black", color: 0x3F6B4FFF });
    });

    it("should leave out what the game ignores for settings kept before that could be chosen", () => {
      expect(readSettings({ version: 1, editor: { scope: 1 } }).editor.showIgnored).toBe(false);
    });

    it("should read each setting of the canvas by itself, and give one that is not what the format expects its default", () => {
      const settings = readSettings({
        version: 1,
        canvas: { snapThreshold: "near", snapTargets: { guides: 0, grid: false, screen: 1 }, nudge: 2, bigNudge: null, round: false, rulerUnit: "inches", wheel: "zoom", guides: true },
      });

      expect(settings.canvas).toEqual({
        ...DEFAULT_CANVAS_SETTINGS,
        snapTargets: { guides: true, grid: false, screen: true, textdraws: true },
        nudge: 2,
        round: false,
        wheel: EWheelAction.ZOOM,
      });
    });

    it("should bring the numbers of the canvas back within their limits", () => {
      const settings = readSettings({ version: 1, canvas: { snapThreshold: 900, nudge: 0, bigNudge: 1e9, roundStep: 0.004 } });

      expect(settings.canvas.snapThreshold).toBe(SNAP_THRESHOLD_MAX);
      expect(settings.canvas.nudge).toBe(STEP_MIN);
      expect(settings.canvas.bigNudge).toBe(STEP_MAX);
      expect(settings.canvas.roundStep).toBe(STEP_MIN);
    });

    it("should leave every command its defaults when the shortcuts are not what the keymap saves", () => {
      expect(readSettings({ version: 1, shortcuts: { "edit.undo": ["mod+u"] } }).shortcuts).toEqual({});
      expect(readSettings({ version: 1, shortcuts: { version: 1, overrides: { "edit.undo": ["mod+mod+u"] } } }).shortcuts).toEqual({});
      expect(readSettings({ version: 1, shortcuts: { version: 2, overrides: {} } }).shortcuts).toEqual({});
      expect(readSettings({ version: 1, shortcuts: "none" }).shortcuts).toEqual({});
    });

    it("should keep a shortcut a command was written with more than once only once, where it first was", () => {
      const shortcuts = { version: 1, overrides: { "edit.undo": ["mod+u", "mod+z", "mod+u", "mod+u"], "edit.redo": ["mod+y"] } };
      const read = readSettings({ ...DEFAULT_SETTINGS, shortcuts }).shortcuts;

      expect(read["edit.undo"]?.map(shortcut => shortcut.key)).toEqual(["u", "z"]);
      expect(read["edit.redo"]?.map(shortcut => shortcut.key)).toEqual(["y"]);
      expect(parseSettings(JSON.stringify({ ...DEFAULT_SETTINGS, shortcuts }))[1]?.shortcuts).toEqual(read);
    });

    it("should keep the shortcuts of a command this build does not have, for the build that has it", () => {
      const settings = readSettings({ version: 1, shortcuts: { version: 1, overrides: { "future.command": ["f9"] } } });

      expect(settings.shortcuts).toEqual({ "future.command": [{ mod: false, alt: false, shift: false, key: "f9" }] });
    });

    it("should read each view option by itself, and give one that is not what the format expects its default", () => {
      const settings = readSettings({ version: 1, view: { grid: true, rulers: "no", guides: false, snapping: false, outline: true, gridSize: "large", margins: true } });

      expect(settings.view).toEqual({ grid: true, rulers: DEFAULT_VIEW_OPTIONS.rulers, guides: false, snapping: false, outline: true, gridSize: DEFAULT_VIEW_OPTIONS.gridSize });
      expect(readSettings({ version: 1, view: { outline: "yes" } }).view.outline).toBe(DEFAULT_VIEW_OPTIONS.outline);
    });

    it("should bring the size of the grid back within what a grid can be", () => {
      expect(readSettings({ version: 1, view: { gridSize: 0 } }).view.gridSize).toBe(GRID_SIZE_MIN);
      expect(readSettings({ version: 1, view: { gridSize: 4000 } }).view.gridSize).toBe(GRID_SIZE_MAX);
      expect(readSettings({ version: 1, view: { gridSize: 7.5 } }).view.gridSize).toBe(8);
      expect(readSettings({ version: 1, view: { gridSize: Number.NaN } }).view.gridSize).toBe(DEFAULT_VIEW_OPTIONS.gridSize);
    });
  });

  describe("resizing a panel", () => {
    it("should set the width of the panel and leave the other panel alone", () => {
      const settings = resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 300);

      expect(settings.panels.side).toEqual({ width: 300, collapsed: false });
      expect(settings.panels.sheet).toBe(DEFAULT_SETTINGS.panels.sheet);
    });

    it("should keep the width within what a panel can be", () => {
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 0).panels.side.width).toBe(PANEL_MIN_WIDTH);
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 9999).panels.side.width).toBe(PANEL_MAX_WIDTH);
    });

    it("should return the same settings when the panel is already that wide", () => {
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, PANEL_DEFAULT_WIDTH)).toBe(DEFAULT_SETTINGS);
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, PANEL_DEFAULT_WIDTH + 0.2)).toBe(DEFAULT_SETTINGS);
    });

    it("should not change the settings it is given", () => {
      resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 300);

      expect(DEFAULT_SETTINGS.panels.side.width).toBe(PANEL_DEFAULT_WIDTH);
    });
  });

  describe("toggling a panel", () => {
    it("should close a panel that is open, at the width it had", () => {
      const settings = togglePanel(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 300), EPanel.SIDE);

      expect(settings.panels.side).toEqual({ width: 300, collapsed: true });
    });

    it("should open a panel that is closed", () => {
      const settings = togglePanel(togglePanel(DEFAULT_SETTINGS, EPanel.SIDE), EPanel.SIDE);

      expect(settings.panels.side.collapsed).toBe(false);
      expect(settings).toEqual(DEFAULT_SETTINGS);
    });

    it("should leave the other panel alone", () => {
      const settings = togglePanel(DEFAULT_SETTINGS, EPanel.SIDE);

      expect(settings.panels.sheet).toBe(DEFAULT_SETTINGS.panels.sheet);
    });
  });

  describe("sharing the side panel", () => {
    it("should change what of it is asked for, and leave everything else alone", () => {
      const settings = changeHalves(DEFAULT_SETTINGS, { share: 0.7 });

      expect(settings.halves).toEqual({ share: 0.7, collapsed: null });
      expect(settings.panels).toBe(DEFAULT_SETTINGS.panels);
      expect(changeHalves(settings, { collapsed: EHalf.LAYERS }).halves).toEqual({ share: 0.7, collapsed: EHalf.LAYERS });
    });

    it("should keep the share within the whole, and short enough to be read", () => {
      expect(clampShare(1 / 3)).toBe(0.3333);
      expect(clampShare(-1)).toBe(0);
      expect(clampShare(2)).toBe(1);
      expect(clampShare(Number.NaN)).toBe(0);
    });

    it("should return the same settings when it is shared so already", () => {
      expect(changeHalves(DEFAULT_SETTINGS, { share: HALF_DEFAULT_SHARE, collapsed: null })).toBe(DEFAULT_SETTINGS);
    });
  });

  describe("keeping the view options", () => {
    it("should keep the options and leave everything else alone", () => {
      const options = { grid: true, rulers: false, guides: true, snapping: false, outline: false, gridSize: 32 };
      const settings = keepViewOptions(DEFAULT_SETTINGS, options);

      expect(settings.view).toEqual(options);
      expect(settings.panels).toBe(DEFAULT_SETTINGS.panels);
      expect(settings.canvas).toBe(DEFAULT_SETTINGS.canvas);
    });

    it("should keep the grid at a size a grid can have", () => {
      expect(keepViewOptions(DEFAULT_SETTINGS, { ...DEFAULT_VIEW_OPTIONS, gridSize: 0.2 }).view.gridSize).toBe(GRID_SIZE_MIN);
    });

    it("should return the same settings when they already have the options", () => {
      expect(keepViewOptions(DEFAULT_SETTINGS, { ...DEFAULT_VIEW_OPTIONS })).toBe(DEFAULT_SETTINGS);
    });
  });

  describe("writing", () => {
    it("should make the value the settings are kept as, with the shortcuts the way the keymap saves them", () => {
      expect(toSettingsRecord(HELD)).toEqual(KEPT);
    });

    it("should write the text of a file that is read back as the same settings", () => {
      const text = serializeSettings(HELD);

      expect(text).toContain("\n  \"version\": 1");
      expect(parseSettings(text)).toEqual([null, HELD]);
    });
  });

  describe("reading a file", () => {
    it("should read the settings of a file", () => {
      expect(parseSettings(JSON.stringify(KEPT))).toEqual([null, HELD]);
    });

    it("should refuse what is not JSON, and what is not an object", () => {
      expect(parseSettings("{\"version\":1,")[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
      expect(parseSettings("[1, 2]")[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
      expect(parseSettings("null")[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
    });

    it("should refuse settings in another version", () => {
      expect(parseSettings(JSON.stringify({ ...KEPT, version: 2 }))[0]?.message).toBe("It was made with a newer version of SATD. Reload to get that version, then try again.");
      expect(parseSettings(JSON.stringify({ document: {}, editor: {} }))[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
    });

    it("should refuse a project, which has a version and an editor's part of its own, and would reset every setting", () => {
      const project = serializeProject(createProject(createDocument({ name: "Speedometer" }), { screen: { width: 1280, height: 720 } }));

      expect(parseSettings(project)[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
    });

    it("should refuse a file that lacks a part of the settings", () => {
      const { canvas: _, ...rest } = KEPT;

      expect(parseSettings(JSON.stringify(rest))[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
      expect(parseSettings(JSON.stringify({ ...KEPT, view: [true] }))[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
      expect(parseSettings(JSON.stringify({ version: 1 }))[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
    });

    it("should refuse shortcuts the keymap does not read, and say which", () => {
      const [error, settings] = parseSettings(JSON.stringify({ ...KEPT, shortcuts: { version: 1, overrides: { "edit.undo": ["hyper+u"] } } }));

      expect(settings).toBeNull();
      expect(error?.message).toContain("The shortcuts cannot be read. overrides[\"edit.undo\"][0]");
    });

    it("should refuse a file without shortcuts", () => {
      const { shortcuts: _, ...rest } = KEPT;

      expect(parseSettings(JSON.stringify(rest))[0]?.message).toBe("There are no SATD settings in it, or a part of them is missing.");
    });

    it("should bring what is out of its limits back within them, and leave out what the format does not have", () => {
      const whole = toSettingsRecord(DEFAULT_SETTINGS) as Record<string, unknown>;
      const [, settings] = parseSettings(JSON.stringify({ ...whole, theme: "light", canvas: { snapThreshold: 4000 } }));

      expect(settings).toEqual({ ...DEFAULT_SETTINGS, canvas: { ...DEFAULT_CANVAS_SETTINGS, snapThreshold: SNAP_THRESHOLD_MAX } });
    });
  });

  describe("changing the canvas", () => {
    it("should change what is given and leave everything else alone", () => {
      const settings = changeCanvas(DEFAULT_SETTINGS, { nudge: 2, wheel: EWheelAction.ZOOM });

      expect(settings.canvas).toEqual({ ...DEFAULT_CANVAS_SETTINGS, nudge: 2, wheel: EWheelAction.ZOOM });
      expect(settings.editor).toBe(DEFAULT_SETTINGS.editor);
      expect(settings.view).toBe(DEFAULT_SETTINGS.view);
    });

    it("should bring a number within its limits", () => {
      const settings = changeCanvas(DEFAULT_SETTINGS, { snapThreshold: 0, nudge: 1000, bigNudge: 0.001, roundStep: 0.333 });

      expect(settings.canvas).toMatchObject({ snapThreshold: SNAP_THRESHOLD_MIN, nudge: STEP_MAX, bigNudge: STEP_MIN, roundStep: 0.33 });
    });

    it("should return the same settings when nothing of the canvas differs", () => {
      expect(changeCanvas(DEFAULT_SETTINGS, {})).toBe(DEFAULT_SETTINGS);
      expect(changeCanvas(DEFAULT_SETTINGS, { nudge: DEFAULT_CANVAS_SETTINGS.nudge, snapTargets: { ...DEFAULT_CANVAS_SETTINGS.snapTargets } })).toBe(DEFAULT_SETTINGS);
    });
  });

  describe("changing the editor", () => {
    it("should change what is given and leave everything else alone", () => {
      const settings = changeEditor(DEFAULT_SETTINGS, { scope: EScope.PLAYER });

      expect(settings.editor).toEqual({ ...DEFAULT_EDITOR_SETTINGS, scope: EScope.PLAYER });
      expect(settings.canvas).toBe(DEFAULT_SETTINGS.canvas);
    });

    it("should bring the default screen to a size a screen can have", () => {
      expect(changeEditor(DEFAULT_SETTINGS, { screen: { width: 10, height: 1e6 } }).editor.screen).toEqual({ width: SCREEN_MIN.width, height: SCREEN_MAX.height });
    });

    it("should return the same settings when nothing of the editor differs", () => {
      expect(changeEditor(DEFAULT_SETTINGS, { screen: { ...DEFAULT_SCREEN } })).toBe(DEFAULT_SETTINGS);
    });
  });

  describe("what shows of the HUD", () => {
    it("should be none of it to start with, as the current client has it", () => {
      expect(Object.values(DEFAULT_SETTINGS.hud.parts).some(Boolean)).toBe(false);
      expect(DEFAULT_SETTINGS.hud).toMatchObject({ client: EHudClient.CURRENT, chatLines: 10, typing: false });
    });

    it("should be changed by itself, with a chat of as many lines as it can have", () => {
      const settings = changeHud(DEFAULT_SETTINGS, { parts: { ...DEFAULT_SETTINGS.hud.parts, map: true }, chatLines: 99 });

      expect(settings).toEqual({ ...DEFAULT_SETTINGS, hud: { ...DEFAULT_SETTINGS.hud, parts: { ...DEFAULT_SETTINGS.hud.parts, map: true }, chatLines: 20 } });
      expect(changeHud(DEFAULT_SETTINGS, { typing: false })).toBe(DEFAULT_SETTINGS);
    });

    it("should be read one by one, with the default for what is not what it should be", () => {
      const { hud } = readSettings({ ...KEPT, hud: { parts: { map: true, health: "yes" }, client: "r1", chatLines: 3, typing: 1 } });

      expect(hud).toEqual({ ...DEFAULT_SETTINGS.hud, parts: { ...DEFAULT_SETTINGS.hud.parts, map: true } });
      expect(readSettings({ ...KEPT, hud: null }).hud).toEqual(DEFAULT_SETTINGS.hud);
    });

    it("should be none of it for a file an older build wrote, which is taken all the same", () => {
      const { hud: _hud, ...older } = KEPT;

      expect(parseSettings(JSON.stringify(older))).toEqual([null, { ...HELD, hud: DEFAULT_SETTINGS.hud }]);
    });
  });

  describe("changing the shortcuts", () => {
    it("should take the shortcuts and leave everything else alone", () => {
      const settings = changeShortcuts(DEFAULT_SETTINGS, HELD.shortcuts);

      expect(settings.shortcuts).toBe(HELD.shortcuts);
      expect(settings.canvas).toBe(DEFAULT_SETTINGS.canvas);
    });

    it("should return the same settings when the shortcuts are the ones they have", () => {
      expect(changeShortcuts(DEFAULT_SETTINGS, DEFAULT_SETTINGS.shortcuts)).toBe(DEFAULT_SETTINGS);
    });
  });
});
