import type { ITextDraw } from "@satd/model";
import type { ISize } from "@satd/viewport";

import type { IClickArea, IPlayZone } from "../types/play.type.ts";

import { joinParts } from "@satd/language";
import { normalizeRectangle } from "@satd/layout";
import { getLayerPreview } from "../layers/preview.helper.ts";
import { toRect } from "../textdraw/bounds.helper.ts";
import { cutToScreen, findPlaces, hasRoom, toReadingOrder } from "./place.helper.ts";



/**
 * @description
 * Check if some of a rectangle that is never hit would be on the screen, for it to be shown there as one that is not
 *
 * @param area - The rectangle of a TextDraw
 * @param screen - The size of the game's screen, in pixels
 * @returns True if some of it is, or a line where it has no width or no height, false otherwise
 */
function isOnScreen(area: IClickArea, screen: ISize): boolean {
  const { left, top, right, bottom } = cutToScreen(normalizeRectangle(area.rectangle), screen);

  return left <= right && top <= bottom && left < screen.width && top < screen.height;
}

/**
 * @description
 * List what a player can select on the screen, in the order it is read in, each with where it reacts and where the keyboard points at it.
 * One that is never hit is among them, for whoever wonders why it does nothing. One that lies beyond the screen is not.
 *
 * @param areas - Where the cursor is tested, in the order of the ids
 * @param textdraws - The TextDraws of the document
 * @param screen - The size of the game's screen, in pixels
 * @returns What can be selected
 */
export function listZones(areas: ReadonlyArray<IClickArea>, textdraws: ReadonlyArray<ITextDraw>, screen: ISize): Array<IPlayZone> {
  const known = new Map(textdraws.map(textdraw => [textdraw.id, textdraw]));
  const places = findPlaces(areas, screen);
  const shown = areas.filter(area => isOnScreen(area, screen));

  return toReadingOrder(shown, ({ rectangle }) => normalizeRectangle(rectangle)).map(({ id, rectangle }) => {
    const textdraw = known.get(id);
    const shows = textdraw === undefined ? "" : getLayerPreview(textdraw);

    return {
      id,
      label: joinParts([textdraw?.name ?? id, shows]),
      rect: toRect(cutToScreen(normalizeRectangle(rectangle), screen)),
      isHit: hasRoom(rectangle),
      place: places.get(id) ?? null,
    };
  });
}
