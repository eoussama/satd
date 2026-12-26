import type { IRectangle, IScreen } from "@satd/layout";
import type { TColor } from "@satd/model";

import type { IBarLayout } from "../types/index.ts";

import { getPixelsPerUnit } from "@satd/layout";
import { toChannels, toColor } from "@satd/model";
import { ARMOUR_BAR, ARMOUR_COLOR, BAR_EDGE, BAR_EDGE_COLOR, BAR_HEIGHT, HEALTH_BAR, HEALTH_COLOR, HEALTH_LEFT, HUD_TOPS, MAX_HEALTH } from "../consts/index.ts";
import { fromRight, toPixelsAcross, toPixelsDown, toRaisedTop } from "./place.helper.ts";



/**
 * @description
 * Halve a color, which is what the game gives the part of a bar that is gone. Each channel is cut to a whole number.
 *
 * @param color - The color of the bar
 * @returns The color, half as bright and as solid
 */
function toGone(color: TColor): TColor {
  const { red, green, blue, alpha } = toChannels(color);

  return toColor({ red: red >> 1, green: green >> 1, blue: blue >> 1, alpha });
}

/**
 * @description
 * Fill a bar: what is left of it, what is gone, and the edges over both
 *
 * @param rectangle - The rectangle of the bar
 * @param share - How much is left, of 100. More than that is a full bar.
 * @param color - The color of what is left
 * @param screen - The screen
 * @returns The bar
 */
function fillBar(rectangle: IRectangle, share: number, color: TColor, screen: IScreen): IBarLayout {
  const { left, top, right, bottom } = rectangle;
  const unit = getPixelsPerUnit(screen);
  const edge = { x: BAR_EDGE * unit.x, y: BAR_EDGE * unit.y };
  const end = Math.min(right, left + (right - left) * Math.max(share, 0) / 100);
  const edges = [
    { left, top, right, bottom: top + edge.y },
    { left, top: bottom - edge.y, right, bottom },
    { left, top, right: left + edge.x, bottom },
    { left: right - edge.x, top, right, bottom },
  ];

  return {
    rectangle,
    pieces: [
      { rectangle: { left, top, right: end, bottom }, color },
      { rectangle: { left: end, top, right, bottom }, color: toGone(color) },
      ...edges.map(piece => ({ rectangle: piece, color: BAR_EDGE_COLOR })),
    ],
  };
}

/**
 * @description
 * Find where the game draws the bar of the health, for a player who has 100 at the most, as in SA-MP.
 * Its length is a share of the longest one, cut to whole pixels, and it ends where that one does.
 * See "The right side" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param health - How much health the player has
 * @returns The bar
 */
export function layoutHealth(screen: IScreen, health: number): IBarLayout {
  const length = Math.trunc(Math.fround(Math.fround(toPixelsAcross(MAX_HEALTH, screen) * HEALTH_BAR.length) / HEALTH_BAR.health));
  const left = Math.fround(Math.fround(toPixelsAcross(HEALTH_BAR.length, screen) - length) + Math.trunc(fromRight(HEALTH_LEFT, screen)));
  const top = Math.trunc(toRaisedTop(HUD_TOPS.health, screen));

  return fillBar({ left, top, right: left + length, bottom: top + Math.trunc(toPixelsDown(BAR_HEIGHT, screen)) }, health, HEALTH_COLOR, screen);
}

/**
 * @description
 * Find where the game draws the bar of the armour, which shows for a player who has more than 1 of it.
 * See "The right side" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param armour - How much armour the player has
 * @returns The bar
 */
export function layoutArmour(screen: IScreen, armour: number): IBarLayout {
  const left = Math.trunc(fromRight(ARMOUR_BAR.left, screen));
  const top = Math.trunc(toRaisedTop(HUD_TOPS.armour, screen));

  return fillBar({
    left,
    top,
    right: left + Math.trunc(toPixelsAcross(ARMOUR_BAR.length, screen)),
    bottom: top + Math.trunc(toPixelsDown(BAR_HEIGHT, screen)),
  }, armour, ARMOUR_COLOR, screen);
}
