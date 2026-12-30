import { describe, expect, it, vi } from "vitest";

import { useHalvesStore } from "../../state/halves.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { HALF_COLLAPSE_HEIGHT, HALF_MIN_HEIGHT } from "../consts/panel.const.ts";
import { EHalf } from "../enums/half.enum.ts";
import { ELayersTab } from "../enums/layers-tab.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { describeShare, getOtherHalf, getPropertiesHeight, isHalfShown, isTooLow, readCollapsedHalf, readShare, shareAt, showHalf, showLayersTab, subscribeToHalves, toggleHalf } from "./half.helper.ts";



/**
 * @description
 * Collapse a half, or neither, as the user does
 *
 * @param collapsed - The half
 */
function collapse(collapsed: (typeof EHalf)[keyof typeof EHalf] | null): void {
  useSettingsStore.getState().setHalves({ collapsed });
}

describe("the halves of the side panel", () => {
  it("should each have the other one", () => {
    expect(getOtherHalf(EHalf.PROPERTIES)).toBe(EHalf.LAYERS);
    expect(getOtherHalf(EHalf.LAYERS)).toBe(EHalf.PROPERTIES);
  });

  describe("their heights", () => {
    it("should be as the share says, in whole pixels", () => {
      expect(getPropertiesHeight(0.5, 801)).toBe(401);
      expect(getPropertiesHeight(0.25, 800)).toBe(200);
    });

    it("should leave each its least height", () => {
      expect(getPropertiesHeight(0.05, 800)).toBe(HALF_MIN_HEIGHT);
      expect(getPropertiesHeight(0.95, 800)).toBe(800 - HALF_MIN_HEIGHT);
      expect(getPropertiesHeight(0.5, 2 * HALF_MIN_HEIGHT)).toBe(HALF_MIN_HEIGHT);
    });

    it("should be too low for both where one would have less than that, and not while nothing is known of it", () => {
      expect(isTooLow(2 * HALF_MIN_HEIGHT)).toBe(false);
      expect(isTooLow(2 * HALF_MIN_HEIGHT - 1)).toBe(true);
      expect(isTooLow(0)).toBe(false);
    });
  });

  describe("the line dragged somewhere", () => {
    it("should share the panel there", () => {
      expect(shareAt(300, 800)).toEqual({ share: 300 / 800, collapsed: null });
    });

    it("should stop at the least height of either, and collapse the one that is left no room", () => {
      expect(shareAt(HALF_COLLAPSE_HEIGHT, 800)).toEqual({ share: HALF_MIN_HEIGHT / 800, collapsed: null });
      expect(shareAt(HALF_COLLAPSE_HEIGHT - 1, 800).collapsed).toBe(EHalf.PROPERTIES);
      expect(shareAt(800 - HALF_COLLAPSE_HEIGHT, 800)).toEqual({ share: 1 - HALF_MIN_HEIGHT / 800, collapsed: null });
      expect(shareAt(801 - HALF_COLLAPSE_HEIGHT, 800).collapsed).toBe(EHalf.LAYERS);
      expect(shareAt(-40, 800).collapsed).toBe(EHalf.PROPERTIES);
    });
  });

  describe("which is collapsed", () => {
    it("should be the one the user left so", () => {
      expect(readCollapsedHalf()).toBeNull();

      collapse(EHalf.LAYERS);

      expect(readCollapsedHalf()).toBe(EHalf.LAYERS);
    });

    it("should be the one that gives way in a panel too low for both, unless the user collapsed the other", () => {
      useHalvesStore.getState().measure(240);

      expect(readCollapsedHalf()).toBe(EHalf.LAYERS);

      collapse(EHalf.PROPERTIES);

      expect(readCollapsedHalf()).toBe(EHalf.PROPERTIES);
    });

    it("should be said, with how much each has", () => {
      useSettingsStore.getState().setHalves({ share: 0.6 });

      expect([readShare(), describeShare()]).toEqual([60, "Properties 60%, layers 40%"]);

      // As it shows, where the share would leave the layers too little.
      useHalvesStore.getState().measure(340);

      expect([readShare(), describeShare()]).toEqual([53, "Properties 53%, layers 47%"]);

      collapse(EHalf.PROPERTIES);

      expect([readShare(), describeShare()]).toEqual([0, "Properties collapsed"]);
    });
  });

  describe("showing one", () => {
    it("should open the panel and the half, as it was shared", () => {
      useSettingsStore.getState().setHalves({ share: 0.3, collapsed: EHalf.LAYERS });
      useSettingsStore.getState().togglePanel(EPanel.SIDE);

      expect(isHalfShown(EHalf.LAYERS)).toBe(false);
      expect(isHalfShown(EHalf.PROPERTIES)).toBe(false);

      showHalf(EHalf.LAYERS);

      expect(isHalfShown(EHalf.LAYERS)).toBe(true);
      expect(useSettingsStore.getState().settings.halves).toEqual({ share: 0.3, collapsed: null });
    });

    it("should change nothing of one that shows", () => {
      const { settings } = useSettingsStore.getState();

      showHalf(EHalf.LAYERS);

      expect(useSettingsStore.getState().settings).toBe(settings);
    });

    it("should have the other one give way to it where there is no room for both, for as long as that is so", () => {
      useHalvesStore.getState().measure(240);
      showHalf(EHalf.LAYERS);

      expect([isHalfShown(EHalf.PROPERTIES), isHalfShown(EHalf.LAYERS)]).toEqual([false, true]);

      useHalvesStore.getState().measure(640);

      expect([isHalfShown(EHalf.PROPERTIES), isHalfShown(EHalf.LAYERS)]).toEqual([true, true]);
    });

    it("should show a tab of the layers", () => {
      collapse(EHalf.LAYERS);
      showLayersTab(ELayersTab.ISSUES);

      expect(isHalfShown(EHalf.LAYERS)).toBe(true);
      expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
    });
  });

  describe("toggling one", () => {
    it("should collapse one that shows, which leaves the other open, and open it again", () => {
      toggleHalf(EHalf.PROPERTIES);

      expect(readCollapsedHalf()).toBe(EHalf.PROPERTIES);

      toggleHalf(EHalf.LAYERS);

      expect(readCollapsedHalf()).toBe(EHalf.LAYERS);

      toggleHalf(EHalf.LAYERS);

      expect(readCollapsedHalf()).toBeNull();
    });
  });

  it("should be told of as either is collapsed, shared otherwise or gives way, and not of other settings", () => {
    const listener = vi.fn();
    const stop = subscribeToHalves(listener);

    useSettingsStore.getState().togglePanel(EPanel.SHEET);

    expect(listener).not.toHaveBeenCalled();

    useSettingsStore.getState().setHalves({ share: 0.4 });
    useHalvesStore.getState().measure(500);

    expect(listener).toHaveBeenCalledTimes(2);

    stop();
    useHalvesStore.getState().measure(600);

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
