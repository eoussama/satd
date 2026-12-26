import { describe, expect, it, vi } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { fitView, isSameCamera } from "./camera.helper.ts";
import { keepFitted } from "./fitted.helper.ts";
import { getScreenRect } from "./units.helper.ts";



/**
 * @description
 * Check if the game's screen is fitted to the stage
 *
 * @returns True if it is, false otherwise
 */
function isWhole(): boolean {
  const { camera, options, screen, stage } = useViewStore.getState();

  return isSameCamera(camera, fitView(getScreenRect(screen), stage, options));
}

describe("a view that is fitted", () => {
  it("should stay so as the stage loses room to what was just changed, and one the user moved stays where it is", () => {
    const { panBy, resizeStage } = useViewStore.getState();

    resizeStage({ x: 264, y: 40, width: 900, height: 800 });
    keepFitted();
    resizeStage({ x: 264, y: 73, width: 900, height: 767 });

    expect(isWhole()).toBe(true);

    panBy({ x: 5, y: 0 });
    keepFitted();
    resizeStage({ x: 264, y: 40, width: 900, height: 800 });

    expect(isWhole()).toBe(false);
  });

  it("should be left alone when the stage changes for something else later, and when nothing has room yet", () => {
    const { resizeStage } = useViewStore.getState();

    vi.useFakeTimers();
    keepFitted();
    resizeStage({ x: 264, y: 40, width: 900, height: 800 });
    keepFitted();
    vi.advanceTimersByTime(100);
    vi.useRealTimers();

    const { camera } = useViewStore.getState();

    resizeStage({ x: 264, y: 40, width: 700, height: 800 });

    expect(useViewStore.getState().camera).toEqual(camera);
  });
});
