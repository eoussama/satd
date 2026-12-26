import { beforeEach, describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { revealRect } from "./reveal.helper.ts";



/**
 * @description
 * Tell where a rectangle of the world shows on the stage
 *
 * @param x - Its left edge in the world
 * @param y - Its top edge in the world
 * @returns The place of its corner on the stage
 */
function toStage(x: number, y: number): readonly [number, number] {
  const { camera } = useViewStore.getState();

  return [(x - camera.x) * camera.zoom, (y - camera.y) * camera.zoom];
}

describe("bringing something into view", () => {
  beforeEach(() => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 700 });
    useViewStore.getState().zoomTo(1);
  });

  it("should leave the view alone when all of it shows", () => {
    const { camera } = useViewStore.getState();

    revealRect({ x: camera.x + 100, y: camera.y + 100, width: 50, height: 50 });

    expect(useViewStore.getState().camera).toBe(camera);
  });

  it("should move across the canvas to what does not show, and put it in the middle at the zoom there is", () => {
    revealRect({ x: 5000, y: 5000, width: 100, height: 50 });

    expect(useViewStore.getState().camera.zoom).toBe(1);
    // The rulers take 20 pixels from the left and from the top.
    expect(toStage(5000, 5000)).toEqual([20 + (980 - 100) / 2, 20 + (680 - 50) / 2]);
  });

  it("should take what a ruler covers for what does not show", () => {
    const { camera } = useViewStore.getState();

    revealRect({ x: camera.x + 5, y: camera.y + 100, width: 50, height: 50 });

    expect(useViewStore.getState().camera).not.toBe(camera);
  });

  it("should look from further away at what is larger than the view", () => {
    revealRect({ x: 5000, y: 5000, width: 4000, height: 300 });

    expect(useViewStore.getState().camera.zoom).toBeLessThan(1);
    expect(toStage(5000, 5000)[0]).toBeGreaterThan(20);
  });

  it("should do nothing on a stage that was not measured", () => {
    useViewStore.setState(useViewStore.getInitialState(), true);

    const { camera } = useViewStore.getState();

    revealRect({ x: 5000, y: 5000, width: 100, height: 50 });

    expect(useViewStore.getState().camera).toBe(camera);
  });
});
