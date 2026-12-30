import { describe, expect, it } from "vitest";

import { MIDDLE_MIN_WIDTH, PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, SHEET_PANEL_WIDTHS, TOOLBOX_WIDTH } from "../consts/panel.const.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { resizePanel, togglePanel } from "../settings/settings.helper.ts";
import { fitPanels, getMaxPanelWidth, hasRoomForBoth } from "./panel.helper.ts";



describe("a panel", () => {
  const open = togglePanel(DEFAULT_SETTINGS, EPanel.SHEET);

  describe("the widest it can be made", () => {
    it("should be the widest a panel can be in a window with room to spare", () => {
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.SIDE, 1920)).toBe(PANEL_MAX_WIDTH);
      expect(getMaxPanelWidth(open, EPanel.SHEET, 9000)).toBe(SHEET_PANEL_WIDTHS.max);
    });

    it("should leave the stage its least width beside the other panel", () => {
      expect(getMaxPanelWidth(resizePanel(open, EPanel.SIDE, 300), EPanel.SHEET, 1100)).toBe(1100 - MIDDLE_MIN_WIDTH - 300);
      expect(getMaxPanelWidth(open, EPanel.SIDE, 1100)).toBe(1100 - MIDDLE_MIN_WIDTH - SHEET_PANEL_WIDTHS.initial);
    });

    it("should not count the other panel when it is closed", () => {
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.SIDE, 800)).toBe(800 - MIDDLE_MIN_WIDTH);
    });

    it("should leave the toolbox alone uncovered in a window so narrow that the panels lie over the stage", () => {
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.SIDE, 420)).toBe(420 - TOOLBOX_WIDTH);
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.SIDE, 640)).toBe(PANEL_MAX_WIDTH);
    });

    it("should never be below the narrowest a panel can be", () => {
      expect(getMaxPanelWidth(open, EPanel.SIDE, 768)).toBe(PANEL_MIN_WIDTH);
      expect(getMaxPanelWidth(DEFAULT_SETTINGS, EPanel.SIDE, 0)).toBe(PANEL_MIN_WIDTH);
    });
  });

  describe("how wide it shows", () => {
    it("should be as wide as it was left in a window with the room", () => {
      expect(fitPanels(open, 1440)).toEqual({ sheet: SHEET_PANEL_WIDTHS.initial, side: PANEL_DEFAULT_WIDTH });
    });

    it("should give way where the stage would have less than its least width, the text first and then the side panel by what it was made wider", () => {
      const wide = resizePanel(open, EPanel.SIDE, 400);

      expect(fitPanels(open, 960)).toEqual({ sheet: 960 - MIDDLE_MIN_WIDTH - PANEL_DEFAULT_WIDTH, side: PANEL_DEFAULT_WIDTH });
      expect(fitPanels(wide, 1000)).toEqual({ sheet: SHEET_PANEL_WIDTHS.min, side: 1000 - MIDDLE_MIN_WIDTH - SHEET_PANEL_WIDTHS.min });
    });

    it("should be its narrowest at the least, whatever is left to the stage, and the side panel as wide as it starts", () => {
      expect(fitPanels(open, 800)).toEqual({ sheet: SHEET_PANEL_WIDTHS.min, side: PANEL_DEFAULT_WIDTH });
      expect(fitPanels(resizePanel(open, EPanel.SIDE, 210), 800).side).toBe(210);
    });

    it("should give way while the other one is closed too, and take nothing from it then", () => {
      expect(fitPanels(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 480), 800).side).toBe(800 - MIDDLE_MIN_WIDTH);
      expect(fitPanels(togglePanel(open, EPanel.SIDE), 800).sheet).toBe(SHEET_PANEL_WIDTHS.initial);
    });

    it("should be as wide as it was left where the panels lie over the stage, which gives up nothing for them", () => {
      expect(fitPanels(open, 700)).toEqual({ sheet: SHEET_PANEL_WIDTHS.initial, side: PANEL_DEFAULT_WIDTH });
    });
  });

  describe("the room for both", () => {
    it("should be there while the stage keeps its least width beside the two at their narrowest", () => {
      const least = MIDDLE_MIN_WIDTH + SHEET_PANEL_WIDTHS.min + PANEL_DEFAULT_WIDTH;

      expect(hasRoomForBoth(DEFAULT_SETTINGS, least)).toBe(true);
      expect(hasRoomForBoth(DEFAULT_SETTINGS, least - 1)).toBe(false);
    });

    it("should not go by what the side panel was made wider by, which it gives back, and by what it was made narrower", () => {
      const least = MIDDLE_MIN_WIDTH + SHEET_PANEL_WIDTHS.min + PANEL_DEFAULT_WIDTH;

      expect(hasRoomForBoth(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 480), least)).toBe(true);
      expect(hasRoomForBoth(resizePanel(DEFAULT_SETTINGS, EPanel.SIDE, 200), least - 64)).toBe(true);
    });
  });
});
