import { describe, expect, it } from "vitest";

import { useGameStore } from "../../state/game.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { DEFAULT_VIEW_OPTIONS } from "../consts/view.const.ts";
import { EOutlineReason } from "../enums/outline-reason.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { getOutlineReason, getViewMode, readOutlineReason, readViewMode } from "./mode.helper.ts";



const CHOSEN = { ...DEFAULT_VIEW_OPTIONS, outline: true };

describe("the view the stage shows", () => {
  describe("getViewMode", () => {
    it("should be the game view when files of the game are known and the browser paints with WebGL2", () => {
      expect(getViewMode(DEFAULT_VIEW_OPTIONS, true, true)).toBe(EViewMode.GAME);
      expect(getOutlineReason(DEFAULT_VIEW_OPTIONS, true, true)).toBeNull();
    });

    it("should be the outline view when the user chose it", () => {
      expect(getViewMode(CHOSEN, true, true)).toBe(EViewMode.OUTLINE);
      expect(getOutlineReason(CHOSEN, true, true)).toBe(EOutlineReason.CHOSEN);
    });

    it("should be the outline view while nothing is known of the game, whatever the user chose", () => {
      expect(getViewMode(DEFAULT_VIEW_OPTIONS, false, true)).toBe(EViewMode.OUTLINE);
      expect(getOutlineReason(DEFAULT_VIEW_OPTIONS, false, true)).toBe(EOutlineReason.NO_GAME);
      expect(getOutlineReason(CHOSEN, false, true)).toBe(EOutlineReason.NO_GAME);
    });

    it("should be the outline view in a browser without WebGL2, whatever the user chose", () => {
      expect(getViewMode(DEFAULT_VIEW_OPTIONS, true, false)).toBe(EViewMode.OUTLINE);
      expect(getOutlineReason(DEFAULT_VIEW_OPTIONS, true, false)).toBe(EOutlineReason.NO_WEBGL);
      expect(getOutlineReason(CHOSEN, true, false)).toBe(EOutlineReason.NO_WEBGL);
    });

    it("should say that the game is missing before it says that WebGL2 is, since the files come first", () => {
      expect(getOutlineReason(DEFAULT_VIEW_OPTIONS, false, false)).toBe(EOutlineReason.NO_GAME);
    });
  });

  describe("read from the stores", () => {
    it("should be the outline view to start with, since nothing is known of the game", () => {
      expect(readViewMode()).toBe(EViewMode.OUTLINE);
      expect(readOutlineReason()).toBe(EOutlineReason.NO_GAME);
    });

    it("should be the outline view while the game view is the one to show and paints nothing", () => {
      useGameStore.getState().take(TEST_REPORT);
      useViewStore.getState().setPainting(false);

      expect(readViewMode()).toBe(EViewMode.OUTLINE);
      expect(readOutlineReason()).toBe(EOutlineReason.NOT_PAINTED);

      useViewStore.getState().toggleOption(EViewOption.OUTLINE);

      expect(readOutlineReason()).toBe(EOutlineReason.CHOSEN);
    });

    it("should be the game view once files of the game are known", () => {
      useGameStore.getState().take(TEST_REPORT);

      expect(readViewMode()).toBe(EViewMode.GAME);
      expect(readOutlineReason()).toBeNull();
    });

    it("should follow what the user chooses, and whether the browser paints with WebGL2", () => {
      useGameStore.getState().take(TEST_REPORT);
      useViewStore.getState().toggleOption(EViewOption.OUTLINE);

      expect(readOutlineReason()).toBe(EOutlineReason.CHOSEN);

      useViewStore.getState().toggleOption(EViewOption.OUTLINE);
      useViewStore.getState().setWebgl(false);

      expect(readOutlineReason()).toBe(EOutlineReason.NO_WEBGL);
    });
  });
});
