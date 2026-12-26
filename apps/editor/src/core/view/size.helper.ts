import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { IScreenLayout } from "../types/layout.type.ts";

import { getBounds } from "@satd/snap";
import { formatSize } from "../properties/number.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { worldToCanvasRect } from "./units.helper.ts";



/**
 * @description
 * Tell how large what is selected is on the game's screen: the one TextDraw by the frame its handles are on,
 * and several by the rectangle around them all
 *
 * @param textdraws - The selected TextDraws
 * @param layout - The layout of the document on the target screen
 * @returns The size in canvas units and in pixels of the target screen, as it is written, or null when nothing is selected
 */
export function describeSize(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout): TNullable<{ readonly units: string; readonly pixels: string }> {
  const [first] = textdraws;
  const frame = textdraws.length === 1 && first !== undefined ? getResizeFrame(first, layout) : null;
  const bounds = frame === null ? getBounds(textdraws.map(textdraw => getTextDrawBounds(textdraw, layout))) : getFrameRect(frame);

  if (bounds === null) {
    return null;
  }

  const units = worldToCanvasRect(bounds, layout.screen);

  return { units: formatSize(units.width, units.height, 2), pixels: `${formatSize(bounds.width, bounds.height, 1)} px` };
}
