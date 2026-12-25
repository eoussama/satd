import { worldToScreenRect } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { FIT_PADDING, RULER_SIZE } from "../consts/view.const.ts";
import { zoomFitCommand } from "./zoom-fit.command.ts";



describe("the zoom to fit command", () => {
  it("should not be available before the stage is measured", () => {
    expect(zoomFitCommand.isAvailable()).toBe(false);

    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 2000 });

    expect(zoomFitCommand.isAvailable()).toBe(true);
  });

  it("should show the game's screen whole again, as large as it goes, wherever the camera was", () => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 2000 });
    useViewStore.getState().zoomTo(8);
    useViewStore.getState().panBy({ x: -5000, y: 1200 });

    zoomFitCommand.run();

    const shown = worldToScreenRect(useViewStore.getState().camera, { x: 0, y: 0, width: 1920, height: 1080 });

    expect(shown.x).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
    expect(shown.width).toBeCloseTo(1000 - RULER_SIZE - FIT_PADDING * 2, 6);
    expect(shown.y + shown.height / 2).toBeCloseTo((2000 + RULER_SIZE) / 2, 6);
  });

  it("should leave its shortcut to a field, where it types a character", () => {
    expect(zoomFitCommand.whileTyping).toBe(false);
  });
});
