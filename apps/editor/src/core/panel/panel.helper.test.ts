import { describe, expect, it } from "vitest";

import { PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, SHEET_PANEL_WIDTHS, STAGE_MIN_WIDTH } from "../consts/panel.const.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESide } from "../enums/side.enum.ts";
import { resizePanel, togglePanel } from "../settings/settings.helper.ts";
import { findCrowding, fitPanels, getDraggedWidth, getMaxPanelWidth } from "./panel.helper.ts";



describe("a panel", () => {
  describe("the width a drag asks for", () => {
    it("should grow a panel at the left as its edge is dragged to the right, and shrink it to the left", () => {
      expect(getDraggedWidth(ESide.LEFT, 248, 40)).toBe(288);
      expect(getDraggedWidth(ESide.LEFT, 248, -40)).toBe(208);
    });

    it("should grow a panel at the right as its edge is dragged to the left, and shrink it to the right", () => {
      expect(getDraggedWidth(ESide.RIGHT, 248, -40)).toBe(288);
      expect(getDraggedWidth(ESide.RIGHT, 248, 40)).toBe(208);
    });

    it("should be the width the panel had when the pointer has not moved", () => {
      expect(getDraggedWidth(ESide.LEFT, 248, 0)).toBe(248);
      expect(getDraggedWidth(ESide.RIGHT, 248, 0)).toBe(248);
    });
  });

  describe("the widest it can be made", () => {
    it("should be the widest a panel can be in a window with room to spare", () => {
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.LAYERS, 1920)).toBe(PANEL_MAX_WIDTH);
    });

    it("should leave the stage its least width beside the other panel", () => {
      const settings = resizePanel(DEFAULT_SETTINGS, EPanel.PROPERTIES, 300);

      expect(getMaxPanelWidth(settings, EPanel.LAYERS, 1000)).toBe(1000 - STAGE_MIN_WIDTH - 300);
      expect(getMaxPanelWidth(settings, EPanel.PROPERTIES, 1000)).toBe(1000 - STAGE_MIN_WIDTH - PANEL_DEFAULT_WIDTH);
    });

    it("should not count the other panel when it is collapsed", () => {
      const settings = togglePanel(DEFAULT_SETTINGS, EPanel.PROPERTIES);

      expect(getMaxPanelWidth(settings, EPanel.LAYERS, 700)).toBe(700 - STAGE_MIN_WIDTH);
    });

    it("should count every open panel, each by its own limits", () => {
      const settings = togglePanel(DEFAULT_SETTINGS, EPanel.SHEET);

      expect(getMaxPanelWidth(settings, EPanel.SHEET, 1920)).toBe(1920 - STAGE_MIN_WIDTH - 2 * PANEL_DEFAULT_WIDTH);
      expect(getMaxPanelWidth(settings, EPanel.SHEET, 9000)).toBe(SHEET_PANEL_WIDTHS.max);
      expect(getMaxPanelWidth(settings, EPanel.LAYERS, 1280)).toBe(1280 - STAGE_MIN_WIDTH - PANEL_DEFAULT_WIDTH - SHEET_PANEL_WIDTHS.initial);
    });

    it("should never be below the narrowest a panel can be", () => {
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.LAYERS, 500)).toBe(PANEL_MIN_WIDTH);
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.LAYERS, 0)).toBe(PANEL_MIN_WIDTH);
    });
  });

  describe("how wide it shows", () => {
    const open = togglePanel(DEFAULT_SETTINGS, EPanel.SHEET);

    it("should be as wide as it was left in a window with the room", () => {
      expect(fitPanels(open, 1440)).toEqual({ layers: PANEL_DEFAULT_WIDTH, sheet: SHEET_PANEL_WIDTHS.initial, properties: PANEL_DEFAULT_WIDTH });
    });

    it("should give way where the stage would have less than its least width, the text first and then the layers", () => {
      expect(fitPanels(open, 1200)).toEqual({ layers: PANEL_DEFAULT_WIDTH, sheet: 1200 - STAGE_MIN_WIDTH - 2 * PANEL_DEFAULT_WIDTH, properties: PANEL_DEFAULT_WIDTH });
      expect(fitPanels(open, 1100)).toEqual({ layers: 1100 - STAGE_MIN_WIDTH - SHEET_PANEL_WIDTHS.min - PANEL_DEFAULT_WIDTH, sheet: SHEET_PANEL_WIDTHS.min, properties: PANEL_DEFAULT_WIDTH });
    });

    it("should be its narrowest at the least, whatever is left to the stage, and the properties as wide as they were left", () => {
      expect(fitPanels(open, 700)).toEqual({ layers: PANEL_MIN_WIDTH, sheet: SHEET_PANEL_WIDTHS.min, properties: PANEL_DEFAULT_WIDTH });
    });

    it("should be as wide as it was left while the text is closed, in any window", () => {
      expect(fitPanels(DEFAULT_SETTINGS, 700)).toMatchObject({ layers: PANEL_DEFAULT_WIDTH, properties: PANEL_DEFAULT_WIDTH });
    });
  });

  describe("what closes for it", () => {
    it("should be nothing in a window with room for the text at its narrowest", () => {
      expect(findCrowding(DEFAULT_SETTINGS, 1440)).toEqual([]);
      expect(findCrowding(DEFAULT_SETTINGS, SHEET_PANEL_WIDTHS.min + STAGE_MIN_WIDTH + 2 * PANEL_DEFAULT_WIDTH)).toEqual([]);
    });

    it("should be as few of the others as make the room, the layers first", () => {
      expect(findCrowding(DEFAULT_SETTINGS, 1024)).toEqual([EPanel.LAYERS]);
      expect(findCrowding(DEFAULT_SETTINGS, 720)).toEqual([EPanel.LAYERS, EPanel.PROPERTIES]);
      expect(findCrowding(togglePanel(DEFAULT_SETTINGS, EPanel.LAYERS), 1024)).toEqual([]);
    });
  });
});
