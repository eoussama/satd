import type { IScreen } from "@satd/layout";

import type { THudClient } from "../enums/index.ts";
import type { IMapLayout, IMapScale } from "../types/index.ts";

import { getPixelsPerUnit } from "@satd/layout";
import { BLIP_REACH, FIXED_MAP_SCALE, FIXED_MAP_SIZE, MAP_LEFT, MAP_RISE, MAP_SIDES, MAP_SIZE, RING_MARGIN, WIDE_RATIO } from "../consts/index.ts";
import { EHudClient } from "../enums/index.ts";



// The game and the client compute in 32-bit floats, and so does every function of this package, with Math.fround,
// where the last digit can decide on which pixel an edge falls.

/**
 * @description
 * Tell how large a client draws the map on a screen. The game stretches it with the screen like everything else.
 * The later clients of SA-MP keep its shape on a screen of 16:10 or wider: its size follows the height of the screen alone then.
 * See "The map" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param client - The client
 * @returns The pixels of a unit of the map, and the units it has
 */
export function getMapScale(screen: IScreen, client: THudClient): IMapScale {
  const ratio = Math.fround(screen.width / screen.height);

  if (client === EHudClient.STRETCHED || ratio < WIDE_RATIO) {
    return { ...getPixelsPerUnit(screen), width: MAP_SIZE.x, height: MAP_SIZE.y };
  }

  const size = client === EHudClient.CURRENT ? FIXED_MAP_SIZE : MAP_SIZE;

  return {
    x: Math.fround(screen.width * Math.fround(FIXED_MAP_SCALE.x / ratio)),
    y: Math.fround(screen.height * FIXED_MAP_SCALE.y),
    width: size.x,
    height: size.y,
  };
}

/**
 * @description
 * Find where a client puts the map on a screen, with its ring, the letter for north and the arrow of the player.
 * The map hangs on the left and the bottom edge of the screen. The camera looks north, so the letter stands at the top,
 * and the player faces away from it, so the arrow points up.
 * See "The map" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param client - The client
 * @returns Where the map and what lies over it are, in pixels
 */
export function layoutMap(screen: IScreen, client: THudClient): IMapLayout {
  const { x, y, width, height } = getMapScale(screen, client);
  const left = Math.fround(MAP_LEFT * x);
  const top = Math.fround(screen.height - Math.fround(MAP_RISE * y));
  const right = Math.fround(left + Math.fround(width * x));
  const bottom = Math.fround(top + Math.fround(height * y));
  const center = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const ring = { left: left - RING_MARGIN * x, top: top - RING_MARGIN * y, right: right + RING_MARGIN * x, bottom: bottom + RING_MARGIN * y };
  const reach = { x: Math.trunc(BLIP_REACH * x), y: Math.trunc(BLIP_REACH * y) };
  const half = reach.x * Math.SQRT1_2;

  return {
    rectangle: { left, top, right, bottom },
    center,
    outline: Array.from({ length: MAP_SIDES }, (_, index) => {
      const angle = index * 2 * Math.PI / MAP_SIDES;

      return { x: center.x + Math.cos(angle) * (right - left) / 2, y: center.y + Math.sin(angle) * (bottom - top) / 2 };
    }),
    ring,
    quarters: [
      { left: ring.left, top: ring.top, right: center.x, bottom: center.y },
      { left: ring.right, top: ring.top, right: center.x, bottom: center.y },
      { left: ring.right, top: ring.bottom, right: center.x, bottom: center.y },
      { left: ring.left, top: ring.bottom, right: center.x, bottom: center.y },
    ],
    north: { left: center.x - reach.x, top: top - reach.y, right: center.x + reach.x, bottom: top + reach.y },
    arrow: { left: center.x + half, top: center.y - half, right: center.x - half, bottom: center.y + half },
  };
}
