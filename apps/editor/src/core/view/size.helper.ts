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
 * How large something is, as it is written
 */
interface ISizeWords {

  /**
   * @description
   * The size in canvas units
   */
  readonly units: string;

  /**
   * @description
   * The size in pixels of the target screen
   */
  readonly pixels: string;
}

/**
 * @description
 * The size that was told last, with what it was told of. The status bar and the words for a screen reader ask for the same one,
 * and that of thousands of TextDraws takes a while to work out.
 */
let told: TNullable<{ readonly textdraws: ReadonlyArray<ITextDraw>; readonly layout: IScreenLayout; readonly size: TNullable<ISizeWords> }> = null;

/**
 * @description
 * Work out how large TextDraws are together on the game's screen
 *
 * @param textdraws - The TextDraws
 * @param layout - The layout of the document on the target screen
 * @returns The size, or null when there are none
 */
function measureSize(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout): TNullable<ISizeWords> {
  const [first] = textdraws;
  const frame = textdraws.length === 1 && first !== undefined ? getResizeFrame(first, layout) : null;
  const bounds = frame === null ? getBounds(textdraws.map(textdraw => getTextDrawBounds(textdraw, layout))) : getFrameRect(frame);

  if (bounds === null) {
    return null;
  }

  const units = worldToCanvasRect(bounds, layout.screen);

  return { units: formatSize(units.width, units.height, 2), pixels: `${formatSize(bounds.width, bounds.height, 1)} px` };
}

/**
 * @description
 * Tell how large what is selected is on the game's screen: the one TextDraw by the frame its handles are on,
 * and several by the rectangle around them all
 *
 * @param textdraws - The selected TextDraws
 * @param layout - The layout of the document on the target screen
 * @returns The size, or null when nothing is selected
 */
export function describeSize(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout): TNullable<ISizeWords> {
  if (told?.textdraws !== textdraws || told.layout !== layout) {
    told = { textdraws, layout, size: measureSize(textdraws, layout) };
  }

  return told.size;
}
