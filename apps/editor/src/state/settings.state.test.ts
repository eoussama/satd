import { EScope } from "@satd/model";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, SHEET_PANEL_WIDTHS } from "../core/consts/panel.const.ts";
import { DEFAULT_SETTINGS, SNAP_THRESHOLD_MAX } from "../core/consts/settings.const.ts";
import { SETTINGS_STORAGE_KEY } from "../core/consts/storage-prefix.const.ts";
import { DEFAULT_VIEW_OPTIONS } from "../core/consts/view.const.ts";
import { EHalf } from "../core/enums/half.enum.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
import { EWheelAction } from "../core/enums/wheel-action.enum.ts";
import { toSettingsRecord } from "../core/settings/settings.helper.ts";
import { useSettingsStore } from "./settings.state.ts";



/**
 * @description
 * Read what the browser keeps of the settings
 *
 * @returns The kept settings, or null when nothing is kept
 */
function kept(): unknown {
  return JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "null");
}

describe("the settings store", () => {
  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.resetModules();
    await import("@satd/language/english");
  });

  describe("starting", () => {
    it("should start from the defaults when the browser kept nothing", async () => {
      vi.resetModules();
      await import("@satd/language/english");

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(DEFAULT_SETTINGS);
    });

    it("should start from what the browser kept", async () => {
      const settings = {
        ...DEFAULT_SETTINGS,
        panels: {
          sheet: { width: 700, collapsed: false },
          side: { width: 400, collapsed: false },
        },
        halves: { share: 0.62, collapsed: EHalf.LAYERS },
        view: { grid: true, rulers: false, guides: true, snapping: true, outline: false, gridSize: 8 },
        editor: { ...DEFAULT_SETTINGS.editor, screen: { width: 2560, height: 1080 } },
        shortcuts: { "edit.undo": [{ mod: true, alt: false, shift: false, key: "u" }] },
      };

      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(toSettingsRecord(settings)));
      vi.resetModules();
      await import("@satd/language/english");

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(settings);
    });

    it("should start from the defaults when what the browser kept is corrupt", async () => {
      localStorage.setItem(SETTINGS_STORAGE_KEY, "{\"version\":1,\"panels\":{\"layers\":{\"wid");
      vi.resetModules();
      await import("@satd/language/english");

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(DEFAULT_SETTINGS);
    });

    it("should start from the defaults when what the browser kept is from another version", async () => {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ version: 0, layersWidth: 320 }));
      vi.resetModules();
      await import("@satd/language/english");

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(DEFAULT_SETTINGS);
    });

    it("should start from the defaults when the browser refuses to read", async () => {
      vi.stubGlobal("localStorage", {
        getItem: () => {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      });
      vi.resetModules();
      await import("@satd/language/english");

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(DEFAULT_SETTINGS);
    });
  });

  describe("resizing a panel", () => {
    it("should set the width of the panel", () => {
      useSettingsStore.getState().resizePanel(EPanel.SIDE, 300);

      expect(useSettingsStore.getState().settings.panels.side.width).toBe(300);
      expect(useSettingsStore.getState().settings.panels.sheet.width).toBe(SHEET_PANEL_WIDTHS.initial);
    });

    it("should keep the width within what a panel can be", () => {
      useSettingsStore.getState().resizePanel(EPanel.SIDE, 12);

      expect(useSettingsStore.getState().settings.panels.side.width).toBe(PANEL_MIN_WIDTH);

      useSettingsStore.getState().resizePanel(EPanel.SIDE, 2000);

      expect(useSettingsStore.getState().settings.panels.side.width).toBe(PANEL_MAX_WIDTH);
    });

    it("should keep the new width in the browser", () => {
      useSettingsStore.getState().resizePanel(EPanel.SIDE, 360);

      expect(kept()).toEqual(toSettingsRecord({
        ...DEFAULT_SETTINGS,
        panels: {
          sheet: { width: SHEET_PANEL_WIDTHS.initial, collapsed: true },
          side: { width: 360, collapsed: false },
        },
      }));
    });

    it("should neither tell its listeners nor write when the panel is already that wide", () => {
      const listener = vi.fn();
      const unsubscribe = useSettingsStore.subscribe(listener);

      useSettingsStore.getState().resizePanel(EPanel.SIDE, PANEL_DEFAULT_WIDTH);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
      expect(kept()).toBeNull();
    });
  });

  describe("toggling a panel", () => {
    it("should collapse a panel that is open, and open it again at the width it had", () => {
      useSettingsStore.getState().resizePanel(EPanel.SIDE, 300);
      useSettingsStore.getState().togglePanel(EPanel.SIDE);

      expect(useSettingsStore.getState().settings.panels.side).toEqual({ width: 300, collapsed: true });

      useSettingsStore.getState().togglePanel(EPanel.SIDE);

      expect(useSettingsStore.getState().settings.panels.side).toEqual({ width: 300, collapsed: false });
    });

    it("should keep the panel collapsed in the browser", () => {
      useSettingsStore.getState().togglePanel(EPanel.SIDE);

      expect(kept()).toEqual(toSettingsRecord({
        ...DEFAULT_SETTINGS,
        panels: {
          sheet: { width: SHEET_PANEL_WIDTHS.initial, collapsed: true },
          side: { width: PANEL_DEFAULT_WIDTH, collapsed: true },
        },
      }));
    });
  });

  describe("sharing the side panel", () => {
    it("should change what of it is asked for, and keep it in the browser", () => {
      useSettingsStore.getState().setHalves({ share: 0.3 });
      useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES });

      expect(useSettingsStore.getState().settings.halves).toEqual({ share: 0.3, collapsed: EHalf.PROPERTIES });
      expect(kept()).toEqual(toSettingsRecord({ ...DEFAULT_SETTINGS, halves: { share: 0.3, collapsed: EHalf.PROPERTIES } }));
    });
  });

  describe("keeping the view", () => {
    it("should keep the view options, in the settings and in the browser", () => {
      const options = { grid: true, rulers: false, guides: true, snapping: false, outline: false, gridSize: 16 };

      useSettingsStore.getState().keepViewOptions(options);

      expect(useSettingsStore.getState().settings.view).toEqual(options);
      expect(kept()).toMatchObject({ view: options });
    });

    it("should neither tell its listeners nor write when it already has what it is given", () => {
      const listener = vi.fn();
      const unsubscribe = useSettingsStore.subscribe(listener);

      useSettingsStore.getState().keepViewOptions({ ...DEFAULT_VIEW_OPTIONS });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
      expect(kept()).toBeNull();
    });
  });

  describe("the canvas", () => {
    it("should change how the canvas behaves, in the settings and in the browser", () => {
      useSettingsStore.getState().setCanvas({ wheel: EWheelAction.ZOOM, nudge: 0.5 });

      expect(useSettingsStore.getState().settings.canvas).toMatchObject({ wheel: EWheelAction.ZOOM, nudge: 0.5 });
      expect(kept()).toMatchObject({ canvas: { wheel: "zoom", nudge: 0.5 } });
    });

    it("should keep a number within its limits", () => {
      useSettingsStore.getState().setCanvas({ snapThreshold: 5000 });

      expect(useSettingsStore.getState().settings.canvas.snapThreshold).toBe(SNAP_THRESHOLD_MAX);
    });

    it("should neither tell its listeners nor write when nothing differs", () => {
      const listener = vi.fn();
      const unsubscribe = useSettingsStore.subscribe(listener);

      useSettingsStore.getState().setCanvas({ nudge: DEFAULT_SETTINGS.canvas.nudge });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
      expect(kept()).toBeNull();
    });
  });

  describe("the editor", () => {
    it("should change what new things start with, in the settings and in the browser", () => {
      useSettingsStore.getState().setEditor({ scope: EScope.PLAYER, screen: { width: 1280, height: 720 } });

      expect(useSettingsStore.getState().settings.editor).toMatchObject({ scope: EScope.PLAYER, screen: { width: 1280, height: 720 } });
      expect(kept()).toMatchObject({ editor: { scope: 1, screen: { width: 1280, height: 720 } } });
    });
  });

  describe("what shows of the HUD", () => {
    it("should be changed in the settings and in the browser", () => {
      const { parts } = useSettingsStore.getState().settings.hud;

      useSettingsStore.getState().setHud({ parts: { ...parts, chat: true }, chatLines: 14 });

      expect(useSettingsStore.getState().settings.hud).toMatchObject({ parts: { chat: true, map: false }, chatLines: 14 });
      expect(kept()).toMatchObject({ hud: { parts: { chat: true, map: false }, chatLines: 14 } });
    });
  });

  describe("the shortcuts", () => {
    it("should take the user's own shortcuts, and keep them the way the keymap saves them", () => {
      useSettingsStore.getState().setShortcuts({ "edit.undo": [{ mod: true, alt: false, shift: false, key: "u" }] });

      expect(useSettingsStore.getState().settings.shortcuts).toEqual({ "edit.undo": [{ mod: true, alt: false, shift: false, key: "u" }] });
      expect(kept()).toMatchObject({ shortcuts: { version: 1, overrides: { "edit.undo": ["mod+u"] } } });
    });
  });

  describe("replacing and resetting", () => {
    it("should take whole settings in place of the current ones, and keep them", () => {
      const settings = { ...DEFAULT_SETTINGS, canvas: { ...DEFAULT_SETTINGS.canvas, bigNudge: 20 } };

      useSettingsStore.getState().replace(settings);

      expect(useSettingsStore.getState().settings).toBe(settings);
      expect(kept()).toMatchObject({ canvas: { bigNudge: 20 } });
    });

    it("should put every setting back to its default", () => {
      useSettingsStore.getState().togglePanel(EPanel.SIDE);
      useSettingsStore.getState().setCanvas({ nudge: 4 });
      useSettingsStore.getState().reset();

      expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
      expect(kept()).toEqual(toSettingsRecord(DEFAULT_SETTINGS));
    });
  });

  it("should be taken as another window kept them, and not be written back", () => {
    const write = vi.fn();
    const text = JSON.stringify(toSettingsRecord({ ...DEFAULT_SETTINGS, canvas: { ...DEFAULT_SETTINGS.canvas, nudge: 3 } }));

    vi.stubGlobal("localStorage", { getItem: (key: string) => key === SETTINGS_STORAGE_KEY ? text : null, setItem: write });
    useSettingsStore.getState().follow();

    expect(useSettingsStore.getState().settings.canvas.nudge).toBe(3);
    expect(write).not.toHaveBeenCalled();
  });

  describe("a browser that keeps nothing", () => {
    it("should still change the settings", () => {
      vi.stubGlobal("localStorage", {
        setItem: () => {
          throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        },
      });

      useSettingsStore.getState().togglePanel(EPanel.SIDE);

      expect(useSettingsStore.getState().settings.panels.side.collapsed).toBe(true);
      expect(useSettingsStore.getState().isKept).toBe(false);
    });

    it("should be kept once the browser takes them again", () => {
      useSettingsStore.setState({ isKept: false });
      localStorage.clear();
      useSettingsStore.getState().keep();

      expect(useSettingsStore.getState().isKept).toBe(true);
      expect(kept()).toEqual(toSettingsRecord(DEFAULT_SETTINGS));
    });
  });
});
