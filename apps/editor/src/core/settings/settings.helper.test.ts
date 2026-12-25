import { describe, expect, it } from "vitest";

import { PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH } from "../consts/panel.const.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { clampPanelWidth, readSettings, resizePanel, togglePanel } from "./settings.helper.ts";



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
      });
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
});
