import { getPixelsPerUnit } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { EHudClient, getMapScale, layoutMap } from "../../src/index.ts";
import { getGap, toEdges } from "../builders/edges.builder.ts";
import { GAME_ROWS } from "../tables/game.table.ts";
import { PICTURE_ROWS } from "../tables/picture.table.ts";



describe("the size of the map", () => {
  it("should be the one everything is stretched by on a screen that is narrower than 16:10", () => {
    for (const client of Object.values(EHudClient)) {
      expect(getMapScale({ width: 1024, height: 768 }, client)).toEqual({ ...getPixelsPerUnit({ width: 1024, height: 768 }), width: 94, height: 76 });
    }
  });

  it("should go by the height of a wide screen alone in the clients that keep its shape", () => {
    for (const client of [EHudClient.CURRENT, EHudClient.DL]) {
      const { x, y } = getMapScale({ width: 1920, height: 1080 }, client);

      expect(x).toBeCloseTo(0.00222 * 1080, 4);
      expect(y).toBeCloseTo(0.00242 * 1080, 4);
      expect(getMapScale({ width: 2560, height: 1080 }, client).x).toBeCloseTo(x, 4);
    }
  });

  it("should take 16:10 for a wide screen, which it is exactly", () => {
    for (const screen of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }, { width: 1680, height: 1050 }, { width: 1920, height: 1200 }]) {
      expect(getMapScale(screen, EHudClient.CURRENT)).toMatchObject({ width: 96, height: 82 });
      expect(getMapScale(screen, EHudClient.DL)).toMatchObject({ width: 94, height: 76 });
    }
  });

  it("should be stretched on every screen by the game alone", () => {
    expect(getMapScale({ width: 1920, height: 1080 }, EHudClient.STRETCHED)).toEqual({ ...getPixelsPerUnit({ width: 1920, height: 1080 }), width: 94, height: 76 });
  });
});

describe("the place of the map", () => {
  it.each(GAME_ROWS)("should be the one the rules give on $screen.width by $screen.height, in every client", ({ screen, maps }) => {
    for (const client of Object.values(EHudClient)) {
      const { center, rectangle, ring, north, arrow } = layoutMap(screen, client);
      const ink = 0.99;

      expect(getGap(toEdges(rectangle), maps[client].map)).toBeLessThan(0.001);
      expect(getGap(toEdges(ring), maps[client].ring)).toBeLessThan(0.001);
      expect(getGap(toEdges(north), maps[client].north)).toBeLessThan(0.001);
      expect(getGap([arrow.right, arrow.top, arrow.left, arrow.bottom], maps[client].arrow)).toBeLessThan(0.001);
      expect(getGap([
        center.x - (center.x - ring.left) * ink,
        center.y - (center.y - ring.top) * ink,
        center.x + (ring.right - center.x) * ink,
        center.y + (ring.bottom - center.y) * ink,
      ], maps[client].ink)).toBeLessThan(0.001);
    }
  });

  it.each(PICTURE_ROWS.flatMap(row => row.ring === undefined ? [] : [{ ...row, seen: row.ring }]))("should be where the ring is in the picture $picture, within two pixels", ({ screen, client, seen }) => {
    const { center, ring } = layoutMap(screen, client);
    const reach = { x: (ring.right - ring.left) / 2 * 0.99, y: (ring.bottom - ring.top) / 2 * 0.99 };

    expect(getGap([center.x - reach.x, center.y - reach.y, center.x + reach.x, center.y + reach.y], seen)).toBeLessThan(2);
  });

  it("should have the middle of the ring's four pieces in its own, with each turned around from the side it comes from", () => {
    const { center, ring, quarters } = layoutMap({ width: 1920, height: 1080 }, EHudClient.CURRENT);

    expect(quarters.map(quarter => [quarter.left, quarter.top])).toEqual([[ring.left, ring.top], [ring.right, ring.top], [ring.right, ring.bottom], [ring.left, ring.bottom]]);
    expect(quarters.every(quarter => quarter.right === center.x && quarter.bottom === center.y)).toBe(true);
  });

  it("should show an ellipse of 24 straight pieces, from its right end down", () => {
    const { center, outline, rectangle } = layoutMap({ width: 1920, height: 1080 }, EHudClient.CURRENT);

    expect(outline).toHaveLength(24);
    expect(outline[0]?.x).toBeCloseTo(rectangle.right, 4);
    expect(outline[0]?.y).toBeCloseTo(center.y, 4);
    expect(outline[6]?.x).toBeCloseTo(center.x, 4);
    expect(outline[6]?.y).toBeCloseTo(rectangle.bottom, 4);
    expect(outline.every(corner => corner.x >= rectangle.left - 0.001 && corner.y >= rectangle.top - 0.001)).toBe(true);
  });
});
