import type { IFontData } from "@satd/fonts";
import type { TCommand } from "@satd/layout";

import type { THudPart } from "../enums/index.ts";
import type { IBarLayout, IHudInit } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { ECommandKind } from "@satd/layout";
import { ARROW_SPRITE, MIN_ARMOUR, NORTH_SPRITE, RING_COLOR, RING_SPRITE } from "../consts/index.ts";
import { EHudPart } from "../enums/index.ts";
import { layoutArmour, layoutHealth } from "./bar.helper.ts";
import { layoutMap } from "./map.helper.ts";
import { createSprite } from "./sprite.helper.ts";
import { createClock, createMoney, createStars, layoutHudText } from "./text.helper.ts";
import { layoutWeapon } from "./weapon.helper.ts";



/**
 * @description
 * Give the rectangles of a bar as what a paint takes
 *
 * @param bar - The bar
 * @returns A command for each rectangle, in the order the game draws them
 */
function paintBar(bar: IBarLayout): Array<TCommand> {
  return bar.pieces.map(({ rectangle, color }) => ({ kind: ECommandKind.RECTANGLE, textdrawId: EHudPart.HEALTH, rectangle, color }));
}

/**
 * @description
 * List what the game paints for a part of its HUD, in the order it paints it. The parts of the client, the chat and the list of kills,
 * are not among them: they are made of letters the game does not have. See paintChat and paintKills.
 * The ground of the map is not listed either, since it is cut to the edge of the map: see listTiles.
 * See docs/rendering/hud.md.
 *
 * @param part - The part
 * @param init - The screen, the client and what the player has
 * @param data - The widths of the glyphs
 * @returns The things to paint, which are none for a part the game shows nothing of, such as the stars of a player who is not wanted
 */
export function listHudPart(part: THudPart, init: IHudInit, data: IFontData): Array<TCommand> {
  const { client, player, screen } = init;

  switch (part) {
    case EHudPart.MAP: {
      const { arrow, north, quarters } = layoutMap(screen, client);

      return [
        ...quarters.flatMap(quarter => createSprite(part, RING_SPRITE, quarter, RING_COLOR)),
        ...createSprite(part, NORTH_SPRITE, north),
        ...createSprite(part, ARROW_SPRITE, arrow),
      ];
    }

    case EHudPart.HEALTH:
      return [...paintBar(layoutHealth(screen, player.health)), ...(player.armour > MIN_ARMOUR ? paintBar(layoutArmour(screen, player.armour)) : [])];

    case EHudPart.MONEY:
      return layoutHudText(createMoney(screen, player.money), data, screen);

    case EHudPart.CLOCK:
      return layoutHudText(createClock(screen, player.clock), data, screen);

    case EHudPart.STARS:
      return createStars(screen, player.stars).flatMap(star => layoutHudText(star, data, screen));

    case EHudPart.WEAPON: {
      const { ammunition, icon } = layoutWeapon(screen, player.weapon);

      return [...createSprite(part, player.weapon.icon, icon), ...(isDefined(ammunition) ? layoutHudText(ammunition, data, screen) : [])];
    }

    default:
      return [];
  }
}
