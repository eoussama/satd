import { describe, expect, it } from "vitest";

import { PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, STAGE_MIN_WIDTH } from "../consts/panel.const.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESide } from "../enums/side.enum.ts";
import { resizePanel, togglePanel } from "../settings/settings.helper.ts";
import { getDraggedWidth, getMaxPanelWidth } from "./panel.helper.ts";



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

    it("should never be below the narrowest a panel can be", () => {
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.LAYERS, 500)).toBe(PANEL_MIN_WIDTH);
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.LAYERS, 0)).toBe(PANEL_MIN_WIDTH);
    });
  });
});
