import { afterEach, describe, expect, it, vi } from "vitest";

import { PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH } from "../core/consts/panel.const.ts";
import { DEFAULT_SCREEN } from "../core/consts/screen.const.ts";
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from "../core/consts/settings.const.ts";
import { DEFAULT_VIEW_OPTIONS } from "../core/consts/view.const.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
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
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  describe("starting", () => {
    it("should start from the defaults when the browser kept nothing", async () => {
      vi.resetModules();

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(DEFAULT_SETTINGS);
    });

    it("should start from what the browser kept", async () => {
      const settings = {
        version: 1,
        panels: {
          layers: { width: 320, collapsed: true },
          properties: { width: 400, collapsed: false },
        },
        screen: { width: 2560, height: 1080 },
        view: { grid: true, rulers: false, snapping: true, gridSize: 8 },
      };

      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      vi.resetModules();

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(settings);
    });

    it("should start from the defaults when what the browser kept is corrupt", async () => {
      localStorage.setItem(SETTINGS_STORAGE_KEY, "{\"version\":1,\"panels\":{\"layers\":{\"wid");
      vi.resetModules();

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(DEFAULT_SETTINGS);
    });

    it("should start from the defaults when what the browser kept is from another version", async () => {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ version: 0, layersWidth: 320 }));
      vi.resetModules();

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

      const { useSettingsStore: fresh } = await import("./settings.state.ts");

      expect(fresh.getState().settings).toEqual(DEFAULT_SETTINGS);
    });
  });

  describe("resizing a panel", () => {
    it("should set the width of the panel", () => {
      useSettingsStore.getState().resizePanel(EPanel.LAYERS, 300);

      expect(useSettingsStore.getState().settings.panels.layers.width).toBe(300);
      expect(useSettingsStore.getState().settings.panels.properties.width).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should keep the width within what a panel can be", () => {
      useSettingsStore.getState().resizePanel(EPanel.LAYERS, 12);
      useSettingsStore.getState().resizePanel(EPanel.PROPERTIES, 2000);

      expect(useSettingsStore.getState().settings.panels.layers.width).toBe(PANEL_MIN_WIDTH);
      expect(useSettingsStore.getState().settings.panels.properties.width).toBe(PANEL_MAX_WIDTH);
    });

    it("should keep the new width in the browser", () => {
      useSettingsStore.getState().resizePanel(EPanel.PROPERTIES, 360);

      expect(kept()).toEqual({
        version: 1,
        panels: {
          layers: { width: PANEL_DEFAULT_WIDTH, collapsed: false },
          properties: { width: 360, collapsed: false },
        },
        screen: DEFAULT_SCREEN,
        view: DEFAULT_VIEW_OPTIONS,
      });
    });

    it("should neither tell its listeners nor write when the panel is already that wide", () => {
      const listener = vi.fn();
      const unsubscribe = useSettingsStore.subscribe(listener);

      useSettingsStore.getState().resizePanel(EPanel.LAYERS, PANEL_DEFAULT_WIDTH);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
      expect(kept()).toBeNull();
    });
  });

  describe("toggling a panel", () => {
    it("should collapse a panel that is open, and open it again at the width it had", () => {
      useSettingsStore.getState().resizePanel(EPanel.LAYERS, 300);
      useSettingsStore.getState().togglePanel(EPanel.LAYERS);

      expect(useSettingsStore.getState().settings.panels.layers).toEqual({ width: 300, collapsed: true });

      useSettingsStore.getState().togglePanel(EPanel.LAYERS);

      expect(useSettingsStore.getState().settings.panels.layers).toEqual({ width: 300, collapsed: false });
    });

    it("should keep the panel collapsed in the browser", () => {
      useSettingsStore.getState().togglePanel(EPanel.PROPERTIES);

      expect(kept()).toEqual({
        version: 1,
        panels: {
          layers: { width: PANEL_DEFAULT_WIDTH, collapsed: false },
          properties: { width: PANEL_DEFAULT_WIDTH, collapsed: true },
        },
        screen: DEFAULT_SCREEN,
        view: DEFAULT_VIEW_OPTIONS,
      });
    });
  });

  describe("keeping the view", () => {
    it("should keep the target screen, in the settings and in the browser", () => {
      useSettingsStore.getState().keepScreen({ width: 1024, height: 768 });

      expect(useSettingsStore.getState().settings.screen).toEqual({ width: 1024, height: 768 });
      expect(kept()).toMatchObject({ screen: { width: 1024, height: 768 } });
    });

    it("should keep the view options, in the settings and in the browser", () => {
      const options = { grid: true, rulers: false, snapping: false, gridSize: 16 };

      useSettingsStore.getState().keepViewOptions(options);

      expect(useSettingsStore.getState().settings.view).toEqual(options);
      expect(kept()).toMatchObject({ view: options });
    });

    it("should neither tell its listeners nor write when it already has what it is given", () => {
      const listener = vi.fn();
      const unsubscribe = useSettingsStore.subscribe(listener);

      useSettingsStore.getState().keepScreen({ ...DEFAULT_SCREEN });
      useSettingsStore.getState().keepViewOptions({ ...DEFAULT_VIEW_OPTIONS });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
      expect(kept()).toBeNull();
    });
  });

  describe("a browser that keeps nothing", () => {
    it("should still change the settings", () => {
      vi.stubGlobal("localStorage", {
        setItem: () => {
          throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        },
      });

      useSettingsStore.getState().togglePanel(EPanel.LAYERS);

      expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(true);
    });
  });
});
