import { describe, expect, it } from "vitest";

import { ARMOR_COLOR, BAR_EDGE_COLOR, HEALTH_COLOR, layoutArmor, layoutHealth } from "../../src/index.ts";
import { getGap, toEdges, toPainted } from "../builders/edges.builder.ts";
import { GAME_ROWS } from "../tables/game.table.ts";
import { PICTURE_ROWS } from "../tables/picture.table.ts";



describe("the bars of the health and the armor", () => {
  it.each(GAME_ROWS)("should be where the rules put them on $screen.width by $screen.height", ({ screen, health, armor }) => {
    expect(getGap(toEdges(layoutHealth(screen, 100).rectangle), health)).toBeLessThan(0.001);
    expect(getGap(toEdges(layoutArmor(screen, 100).rectangle), armor)).toBeLessThan(0.001);
  });

  it.each(PICTURE_ROWS.flatMap(row => row.health === undefined ? [] : [{ ...row, seen: row.health }]))("should paint the pixels of the health in the picture $picture, within one", ({ screen, seen }) => {
    expect(getGap(toPainted(layoutHealth(screen, 100).rectangle), seen)).toBeLessThanOrEqual(1);
  });

  it.each(PICTURE_ROWS.flatMap(row => row.armor === undefined ? [] : [{ ...row, seen: row.armor }]))("should paint the pixels of the armor in the picture $picture, within one", ({ screen, seen }) => {
    expect(getGap(toPainted(layoutArmor(screen, 100).rectangle), seen)).toBeLessThanOrEqual(1);
  });

  it("should draw what is left, then what is gone at half the color, then four black edges inside the bar", () => {
    const { rectangle, pieces } = layoutHealth({ width: 1920, height: 1080 }, 25);
    const [left, gone, ...edges] = pieces;

    expect(left).toEqual({ rectangle: { ...rectangle, right: rectangle.left + 46.25 }, color: HEALTH_COLOR });
    expect(gone).toEqual({ rectangle: { ...rectangle, left: rectangle.left + 46.25 }, color: 0x5A0C0EFF });
    expect(edges).toHaveLength(4);
    expect(edges.every(edge => edge.color === BAR_EDGE_COLOR)).toBe(true);
    expect(edges[0]?.rectangle.bottom).toBeCloseTo(rectangle.top + 2 * 1080 / 448, 3);
    expect(edges[3]?.rectangle.left).toBeCloseTo(rectangle.right - 6, 3);
  });

  it("should have four black rows over the red and three under it at 1280 by 720, as the pictures of it do", () => {
    const { rectangle, pieces } = layoutHealth({ width: 1280, height: 720 }, 100);
    const [top, bottom] = [pieces[2], pieces[3]].map(piece => toPainted(piece?.rectangle ?? rectangle));

    expect([(top?.[3] ?? 0) - (top?.[1] ?? 0) + 1, (bottom?.[3] ?? 0) - (bottom?.[1] ?? 0) + 1]).toEqual([4, 3]);
  });

  it("should be full with more than 100, and empty with less than nothing", () => {
    const screen = { width: 1024, height: 768 };
    const { rectangle, pieces } = layoutArmor(screen, 250);

    expect(pieces[0]).toEqual({ rectangle, color: ARMOR_COLOR });
    expect(layoutArmor(screen, -5).pieces[1]?.rectangle).toEqual(rectangle);
  });
});
