import { describe, expect, it } from "vitest";

import { PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH } from "../consts/panel.const.ts";
import { DEFAULT_SCREEN, SCREEN_MAX, SCREEN_MIN } from "../consts/screen.const.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { DEFAULT_VIEW_OPTIONS, GRID_SIZE_MAX, GRID_SIZE_MIN } from "../consts/view.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { clampPanelWidth, keepScreen, keepViewOptions, readSettings, resizePanel, togglePanel } from "./settings.helper.ts";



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

  describe("reading", () => {
    it("should read settings as they were written", () => {
      const settings = {
        version: 1,
        panels: {
          layers: { width: 320, collapsed: true },
          properties: { width: 210, collapsed: false },
        },
        screen: { width: 1024, height: 768 },
        view: { grid: true, rulers: false, snapping: false, gridSize: 16 },
      };

      expect(readSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
    });

    it("should give the defaults for what is not settings at all", () => {
      expect(readSettings(null)).toBe(DEFAULT_SETTINGS);
      expect(readSettings(undefined)).toBe(DEFAULT_SETTINGS);
      expect(readSettings("settings")).toBe(DEFAULT_SETTINGS);
      expect(readSettings(12)).toBe(DEFAULT_SETTINGS);
      expect(readSettings([1, 2])).toBe(DEFAULT_SETTINGS);
    });

    it("should give the defaults for settings in another version", () => {
      const panels = { layers: { width: 320, collapsed: true } };

      expect(readSettings({ version: 0, panels })).toBe(DEFAULT_SETTINGS);
      expect(readSettings({ version: 2, panels })).toBe(DEFAULT_SETTINGS);
      expect(readSettings({ version: "1", panels })).toBe(DEFAULT_SETTINGS);
      expect(readSettings({ panels })).toBe(DEFAULT_SETTINGS);
    });

    it("should give a panel that is missing its defaults, and keep the other", () => {
      const settings = readSettings({ version: 1, panels: { properties: { width: 400, collapsed: true } } });

      expect(settings.panels.layers).toEqual({ width: PANEL_DEFAULT_WIDTH, collapsed: false });
      expect(settings.panels.properties).toEqual({ width: 400, collapsed: true });
    });

    it("should give every panel its defaults when there are no panels", () => {
      expect(readSettings({ version: 1 })).toEqual(DEFAULT_SETTINGS);
      expect(readSettings({ version: 1, panels: "none" })).toEqual(DEFAULT_SETTINGS);
      expect(readSettings({ version: 1, panels: { layers: null, properties: 4 } })).toEqual(DEFAULT_SETTINGS);
    });

    it("should give a setting that is not what the format expects its default, and keep the others", () => {
      const settings = readSettings({
        version: 1,
        panels: {
          layers: { width: "wide", collapsed: true },
          properties: { width: 300, collapsed: "yes" },
        },
      });

      expect(settings.panels.layers).toEqual({ width: PANEL_DEFAULT_WIDTH, collapsed: true });
      expect(settings.panels.properties).toEqual({ width: 300, collapsed: false });
    });

    it("should bring a width back within what a panel can be", () => {
      const settings = readSettings({
        version: 1,
        panels: {
          layers: { width: 4, collapsed: false },
          properties: { width: 1e9, collapsed: false },
        },
      });

      expect(settings.panels.layers.width).toBe(PANEL_MIN_WIDTH);
      expect(settings.panels.properties.width).toBe(PANEL_MAX_WIDTH);
    });

    it("should give a width that is no number at all its default", () => {
      const settings = readSettings({
        version: 1,
        panels: {
          layers: { width: Number.NaN, collapsed: true },
          properties: { width: Number.POSITIVE_INFINITY, collapsed: false },
        },
      });

      expect(settings.panels.layers).toEqual({ width: PANEL_DEFAULT_WIDTH, collapsed: true });
      expect(settings.panels.properties).toEqual({ width: PANEL_DEFAULT_WIDTH, collapsed: false });
    });

    it("should leave out what the format does not have", () => {
      const settings = readSettings({
        version: 1,
        theme: "light",
        panels: {
          layers: { width: 300, collapsed: false, pinned: true },
          properties: { width: 300, collapsed: false },
          assets: { width: 300, collapsed: false },
        },
      });

      expect(settings).toEqual({
        version: 1,
        panels: {
          layers: { width: 300, collapsed: false },
          properties: { width: 300, collapsed: false },
        },
        screen: DEFAULT_SCREEN,
        view: DEFAULT_VIEW_OPTIONS,
      });
    });

    it("should give settings kept before there was a screen or a view their defaults, and keep the panels", () => {
      const settings = readSettings({
        version: 1,
        panels: {
          layers: { width: 320, collapsed: true },
          properties: { width: 210, collapsed: false },
        },
      });

      expect(settings.panels.layers).toEqual({ width: 320, collapsed: true });
      expect(settings.screen).toEqual(DEFAULT_SCREEN);
      expect(settings.view).toEqual(DEFAULT_VIEW_OPTIONS);
    });

    it("should give a screen that is not a width and a height in numbers the default", () => {
      expect(readSettings({ version: 1, screen: "1920x1080" }).screen).toEqual(DEFAULT_SCREEN);
      expect(readSettings({ version: 1, screen: { width: 1024 } }).screen).toEqual(DEFAULT_SCREEN);
      expect(readSettings({ version: 1, screen: { width: "1024", height: 768 } }).screen).toEqual(DEFAULT_SCREEN);
      expect(readSettings({ version: 1, screen: { width: Number.NaN, height: 768 } }).screen).toEqual(DEFAULT_SCREEN);
      expect(readSettings({ version: 1, screen: { width: 1024, height: Number.POSITIVE_INFINITY } }).screen).toEqual(DEFAULT_SCREEN);
    });

    it("should bring a screen back to whole pixels within what a screen can be", () => {
      expect(readSettings({ version: 1, screen: { width: 1023.6, height: 2 } }).screen).toEqual({ width: 1024, height: SCREEN_MIN.height });
      expect(readSettings({ version: 1, screen: { width: 1e9, height: 1080 } }).screen).toEqual({ width: SCREEN_MAX.width, height: 1080 });
    });

    it("should read each view option by itself, and give one that is not what the format expects its default", () => {
      const settings = readSettings({ version: 1, view: { grid: true, rulers: "no", snapping: false, gridSize: "large", guides: true } });

      expect(settings.view).toEqual({ grid: true, rulers: DEFAULT_VIEW_OPTIONS.rulers, snapping: false, gridSize: DEFAULT_VIEW_OPTIONS.gridSize });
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
      const settings = resizePanel(DEFAULT_SETTINGS, EPanel.LAYERS, 300);

      expect(settings.panels.layers).toEqual({ width: 300, collapsed: false });
      expect(settings.panels.properties).toBe(DEFAULT_SETTINGS.panels.properties);
    });

    it("should keep the width within what a panel can be", () => {
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.PROPERTIES, 0).panels.properties.width).toBe(PANEL_MIN_WIDTH);
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.PROPERTIES, 9999).panels.properties.width).toBe(PANEL_MAX_WIDTH);
    });

    it("should return the same settings when the panel is already that wide", () => {
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.LAYERS, PANEL_DEFAULT_WIDTH)).toBe(DEFAULT_SETTINGS);
      expect(resizePanel(DEFAULT_SETTINGS, EPanel.LAYERS, PANEL_DEFAULT_WIDTH + 0.2)).toBe(DEFAULT_SETTINGS);
    });

    it("should not change the settings it is given", () => {
      resizePanel(DEFAULT_SETTINGS, EPanel.LAYERS, 300);

      expect(DEFAULT_SETTINGS.panels.layers.width).toBe(PANEL_DEFAULT_WIDTH);
    });
  });

  describe("toggling a panel", () => {
    it("should collapse a panel that is open, at the width it had", () => {
      const settings = togglePanel(resizePanel(DEFAULT_SETTINGS, EPanel.LAYERS, 300), EPanel.LAYERS);

      expect(settings.panels.layers).toEqual({ width: 300, collapsed: true });
    });

    it("should open a panel that is collapsed", () => {
      const settings = togglePanel(togglePanel(DEFAULT_SETTINGS, EPanel.PROPERTIES), EPanel.PROPERTIES);

      expect(settings.panels.properties.collapsed).toBe(false);
      expect(settings).toEqual(DEFAULT_SETTINGS);
    });

    it("should leave the other panel alone", () => {
      const settings = togglePanel(DEFAULT_SETTINGS, EPanel.PROPERTIES);

      expect(settings.panels.layers).toBe(DEFAULT_SETTINGS.panels.layers);
    });
  });

  describe("keeping the target screen", () => {
    it("should keep the screen and leave everything else alone", () => {
      const settings = keepScreen(DEFAULT_SETTINGS, { width: 1024, height: 768 });

      expect(settings.screen).toEqual({ width: 1024, height: 768 });
      expect(settings.panels).toBe(DEFAULT_SETTINGS.panels);
      expect(settings.view).toBe(DEFAULT_SETTINGS.view);
    });

    it("should keep the screen at a size a screen can have", () => {
      expect(keepScreen(DEFAULT_SETTINGS, { width: 10, height: 1e6 }).screen).toEqual({ width: SCREEN_MIN.width, height: SCREEN_MAX.height });
    });

    it("should return the same settings when they already have the screen", () => {
      expect(keepScreen(DEFAULT_SETTINGS, { ...DEFAULT_SCREEN })).toBe(DEFAULT_SETTINGS);
    });
  });

  describe("keeping the view options", () => {
    it("should keep the options and leave everything else alone", () => {
      const options = { grid: true, rulers: false, snapping: false, gridSize: 32 };
      const settings = keepViewOptions(DEFAULT_SETTINGS, options);

      expect(settings.view).toEqual(options);
      expect(settings.panels).toBe(DEFAULT_SETTINGS.panels);
      expect(settings.screen).toBe(DEFAULT_SETTINGS.screen);
    });

    it("should keep the grid at a size a grid can have", () => {
      expect(keepViewOptions(DEFAULT_SETTINGS, { ...DEFAULT_VIEW_OPTIONS, gridSize: 0.2 }).view.gridSize).toBe(GRID_SIZE_MIN);
    });

    it("should return the same settings when they already have the options", () => {
      expect(keepViewOptions(DEFAULT_SETTINGS, { ...DEFAULT_VIEW_OPTIONS })).toBe(DEFAULT_SETTINGS);
    });
  });
});
