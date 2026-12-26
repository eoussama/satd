import type { IScreen } from "@satd/layout";

import type { IKill, IKillsLayout } from "../types/index.ts";

import { KILL_ICON_OFFSET, KILL_ICONS, KILL_ROW_GAP, KILL_ROWS, KILLS_PLACE, LONGEST_NAME } from "../consts/index.ts";
import { placeLine } from "./chat.helper.ts";
import { getKillsFont, measureText } from "./interface-font.helper.ts";



/**
 * @description
 * Find where the client writes the list of kills on a screen. Its five rows have places of their own, and the newest kill is in the fifth.
 * See "The list of kills" in docs/rendering/hud.md.
 *
 * @param screen - The screen
 * @param kills - The kills, the oldest first. Those before the last five are out of the list.
 * @returns Where the rows are
 */
export function layoutKills(screen: IScreen, kills: ReadonlyArray<IKill>): IKillsLayout {
  const font = getKillsFont(screen);
  const picture = KILL_ICONS[font.size === 10 ? 10 : 11];
  const room = measureText(LONGEST_NAME, font).width;
  const left = Math.min(Math.trunc(KILLS_PLACE.x * screen.width), screen.width - 2 * room - picture.width);
  const first = Math.trunc(KILLS_PLACE.y * screen.height);
  const shown = kills.slice(-KILL_ROWS);

  return {
    font,
    rows: shown.map(({ killer, victim }, index) => {
      const top = first + (KILL_ROWS - shown.length + index) * (picture.height + KILL_ROW_GAP);
      const icon = { left: left + room + KILL_ICON_OFFSET.x, top: top - KILL_ICON_OFFSET.y };
      const right = icon.left + picture.width;

      return {
        killer: placeLine([killer], left + room - measureText(killer.text, font).width, top, font),
        victim: placeLine([victim], right, top, font),
        icon: { ...icon, right, bottom: icon.top + picture.height },
        square: { left: icon.left + picture.square.left, top: icon.top + picture.square.top, right: icon.left + picture.square.right, bottom: icon.top + picture.square.bottom },
      };
    }),
  };
}
