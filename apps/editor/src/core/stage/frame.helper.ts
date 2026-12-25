import type { TNullable } from "@eoussama/core";

import type { IFrame, IStale } from "../types/frame.type.ts";

import { isSameCamera } from "../view/camera.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";



/**
 * @description
 * Tell which canvases of the stage have to be drawn again, from the frame they show and the one they should show.
 * This is all that decides whether anything is drawn: a change that neither canvas shows draws nothing.
 *
 * - A canvas with no pixels shows nothing, and is never drawn.
 * - Nothing drawn yet, another size of canvas, another camera or another target screen changes both canvases.
 * - Other TextDraws change the content, and so does hiding one or showing it again, and whatever else gives the document
 *   another layout, as other widths of the glyphs do. The name of the document is not drawn, so it changes nothing.
 * - Another selection, or the pointer over another TextDraw, changes the overlay only, which frames them.
 *   So do other TextDraws while any is framed, since a frame follows its TextDraw.
 * - The grid or the rulers coming or going changes the overlay only, and so does another size of grid while the grid is shown,
 *   and other units for the rulers while the rulers are shown.
 * - The pointer moving changes the overlay only, and only while the rulers are shown, which carry its marks.
 * - Snapping draws nothing, so turning it on or off changes nothing.
 *
 * @param drawn - The frame the canvases show, or null when nothing was drawn or what was drawn is lost
 * @param next - The frame they should show
 * @returns Which canvases to draw again
 */
export function findStale(drawn: TNullable<IFrame>, next: IFrame): IStale {
  if (next.pixels.width <= 0 || next.pixels.height <= 0) {
    return { content: false, overlay: false };
  }

  const both = drawn === null
    || !isSameSize(drawn.pixels, next.pixels)
    || drawn.ratio !== next.ratio
    || !isSameCamera(drawn.camera, next.camera)
    || !isSameSize(drawn.screen, next.screen);

  if (both) {
    return { content: true, overlay: true };
  }

  const grid = drawn.options.grid !== next.options.grid || (next.options.grid && drawn.options.gridSize !== next.options.gridSize);
  const rulers = drawn.options.rulers !== next.options.rulers || (next.options.rulers && drawn.rulerUnit !== next.rulerUnit);
  const cursor = next.options.rulers && (drawn.cursor?.x !== next.cursor?.x || drawn.cursor?.y !== next.cursor?.y);

  const content = drawn.document.textdraws !== next.document.textdraws || drawn.hidden !== next.hidden || drawn.layout !== next.layout;
  const framed = next.selection.length > 0 || next.hovered !== null;
  const frames = drawn.selection !== next.selection || drawn.hovered !== next.hovered || (content && framed);

  return { content, overlay: grid || rulers || cursor || frames };
}
