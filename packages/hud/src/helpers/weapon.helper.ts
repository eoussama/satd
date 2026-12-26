import type { IScreen } from "@satd/layout";

import type { IHudWeapon, IWeaponLayout } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { createTextDraw } from "@satd/model";
import { AMMUNITION_DROP, AMMUNITION_TEXTDRAW, WEAPON_LEFT, WEAPON_SIZE, WEAPON_TOP } from "../consts/index.ts";
import { toPixelsAcross, toPixelsDown } from "./place.helper.ts";



/**
 * @description
 * Find where the game shows the weapon in hand, with its ammunition over the lower part of the picture.
 * The picture starts on a whole pixel and ends between two. The middle of the ammunition and its top are whole pixels.
 * See "The weapon" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param weapon - The weapon
 * @returns Where its picture is, and what is printed for its ammunition
 */
export function layoutWeapon(screen: IScreen, weapon: IHudWeapon): IWeaponLayout {
  const { ammunition } = weapon;
  const start = Math.fround(screen.width - Math.fround(toPixelsAcross(WEAPON_LEFT.units, screen) + Math.fround(screen.width * WEAPON_LEFT.share)));
  const [left, top] = [Math.trunc(start), Math.trunc(toPixelsDown(WEAPON_TOP, screen))];
  const width = toPixelsAcross(WEAPON_SIZE.x, screen);

  return {
    icon: { left, top, right: left + width, bottom: top + toPixelsDown(WEAPON_SIZE.y, screen) },
    ammunition: isDefined(ammunition)
      ? {
          textdraw: createTextDraw({ ...AMMUNITION_TEXTDRAW, text: `${ammunition.spare}-${ammunition.clip}` }),
          anchor: {
            x: Math.trunc(Math.fround(start + Math.fround(width * 0.5))),
            y: Math.trunc(Math.fround(toPixelsDown(WEAPON_TOP, screen) + toPixelsDown(AMMUNITION_DROP, screen))),
          },
        }
      : null,
  };
}
