import type { IPoint } from "@satd/viewport";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { createEdgePan, getEdgeDepth, getEdgeSpeed } from "./edge-pan.helper.ts";



/**
 * @description
 * The frames that were asked for and not drawn yet
 */
let frames: Array<FrameRequestCallback> = [];

/**
 * @description
 * Draw the frame that was asked for
 *
 * @param now - Its time, in milliseconds
 */
function draw(now: number): void {
  const due = frames;

  frames = [];
  due.forEach(frame => frame(now));
}

/**
 * @description
 * Read where the camera is
 *
 * @returns The corner of what is in view, in world units, which are the pixels of the stage at a zoom of 1
 */
function corner(): IPoint {
  const { x, y } = useViewStore.getState().camera;

  return { x, y };
}

describe("panning at the edge of the stage", () => {
  beforeEach(() => {
    frames = [];
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    useViewStore.setState({ camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
    useViewStore.getState().toggleOption(EViewOption.RULERS);
  });

  afterEach(() => vi.unstubAllGlobals());

  describe("how far out a place is", () => {
    it("should be nothing between the edges, and grow from a band along each of them on past it", () => {
      expect([500, 24, 976].map(place => getEdgeDepth(place, 0, 1000))).toEqual([0, 0, 0]);
      expect([14, 0, -30].map(place => getEdgeDepth(place, 0, 1000))).toEqual([-10, -24, -54]);
      expect([986, 1000, 1030].map(place => getEdgeDepth(place, 0, 1000))).toEqual([10, 24, 54]);
    });

    it("should leave room between the bands of a small stage", () => {
      expect(getEdgeDepth(15, 0, 30)).toBe(0);
      expect(getEdgeDepth(5, 0, 30)).toBe(-5);
    });

    it("should be faster the further out it is, up to what can be followed", () => {
      expect(getEdgeSpeed(20)).toBeGreaterThan(getEdgeSpeed(10));
      expect(getEdgeSpeed(-10)).toBe(-getEdgeSpeed(10));
      expect(getEdgeSpeed(10_000)).toBe(getEdgeSpeed(5000));
    });
  });

  it("should pan by the time that passes, though nothing more is heard of the pointer, until it comes back", () => {
    const edge = createEdgePan({ x: 500, y: 400 });

    edge.follow({ x: 996, y: 400 });
    draw(1000);
    expect(corner()).toEqual({ x: 0, y: 0 });

    draw(1016);
    const { x } = corner();

    expect(x).toBeCloseTo(getEdgeSpeed(20) * 0.016, 6);

    draw(1048);
    expect(corner().x).toBeCloseTo(x * 3, 6);
    expect(corner().y).toBe(0);

    edge.follow({ x: 700, y: 400 });
    draw(1064);
    expect(frames).toEqual([]);
    expect(corner().x).toBeCloseTo(x * 3, 6);
  });

  it("should pan as far however often the pointer is heard of", () => {
    const edge = createEdgePan({ x: 500, y: 400 });

    for (let time = 0; time <= 160; time += 16) {
      edge.follow({ x: 500, y: 830 });
      edge.follow({ x: 500, y: 830 });
      draw(time);
    }

    expect(corner().y).toBeCloseTo(getEdgeSpeed(54) * 0.16, 6);
  });

  it("should not leap once the page was held up", () => {
    createEdgePan({ x: 500, y: 400 }).follow({ x: 1000, y: 400 });
    draw(0);
    draw(5000);

    expect(corner().x).toBeLessThan(20);
  });

  it("should not pan where the drag began at the edge, until it has been away from it or goes past it", () => {
    const edge = createEdgePan({ x: 990, y: 400 });

    edge.follow({ x: 994, y: 405 });
    expect(frames).toEqual([]);

    edge.follow({ x: 1004, y: 405 });
    expect(frames).toHaveLength(1);

    edge.follow({ x: 900, y: 405 });
    draw(0);
    edge.follow({ x: 994, y: 405 });
    expect(frames).toHaveLength(1);
  });

  it("should count the edge from where a ruler ends", () => {
    useViewStore.getState().toggleOption(EViewOption.RULERS);

    const edge = createEdgePan({ x: 500, y: 400 });

    edge.follow({ x: 40, y: 400 });
    draw(0);
    draw(16);

    expect(corner().x).toBeCloseTo(getEdgeSpeed(-4) * 0.016, 6);
  });

  it("should stop with the drag", () => {
    const edge = createEdgePan({ x: 500, y: 400 });

    edge.follow({ x: 1000, y: 400 });
    draw(0);
    edge.stop();

    expect(frames).toEqual([]);
  });
});
