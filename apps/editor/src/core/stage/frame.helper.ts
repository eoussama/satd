import type { TNullable } from "@eoussama/core";

import type { IFrame, IStale } from "../types/frame.type.ts";

import { EViewMode } from "../enums/view-mode.enum.ts";
import { isSameBackground } from "../view/background.helper.ts";
import { isSameCamera } from "../view/camera.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";



/**
 * @description
 * Tell which canvases of the stage have to be drawn again, from the frame they show and the one they should show.
 * This is all that decides whether anything is drawn: a change that no canvas shows draws nothing.
 *
 * - A canvas with no pixels shows nothing, and is never drawn.
 * - Nothing drawn yet, another size of canvas, another camera, another target screen or another view changes all of them.
 * - Other TextDraws change the content, and so does hiding one or showing it again, and whatever else gives the document
 *   another layout, as other widths of the glyphs do. The name of the document is not drawn, so it changes nothing.
 * - Something else behind the TextDraws changes the content: another background, another picture, or another part of the HUD.
 * - What SA-MP shows over the TextDraws has a canvas of its own, which only changes with it and with what changes every canvas:
 *   so a drag never draws it.
 * - Textures of the game that arrive change the content, which is painted with them. In the game view what changes
 *   the content changes the overlay too, which outlines the TextDraws the game view has no pixels for.
 * - Another selection, or the pointer over another TextDraw or group, changes the overlay only, which frames them.
 *   So do other TextDraws while any is framed, since a frame follows its TextDraw, and locking one of what is selected, which the handles are not on then.
 * - The handles coming or going changes the overlay only, and only while something is selected that has them.
 * - A drag changes the overlay only, by what it shows: its rectangle, what it caught on, its numbers. So do the distances that show while Alt is held,
 *   and the caret of a text that is typed, with what is selected in it.
 * - The grid or the rulers coming or going changes the overlay only, and so does another size of grid while the grid is shown,
 *   and other units for the rulers while the rulers are shown.
 * - A guide that comes, goes or moves changes the overlay only, and so does another one being selected or pointed at.
 * - The pointer moving changes the overlay only, and only while the rulers are shown, which carry its marks.
 * - Snapping draws nothing, so turning it on or off changes nothing.
 *
 * @param drawn - The frame the canvases show, or null when nothing was drawn or what was drawn is lost
 * @param next - The frame they should show
 * @returns Which canvases to draw again
 */
export function findStale(drawn: TNullable<IFrame>, next: IFrame): IStale {
  if (next.pixels.width <= 0 || next.pixels.height <= 0) {
    return { content: false, client: false, overlay: false };
  }

  const both = drawn === null
    || !isSameSize(drawn.pixels, next.pixels)
    || drawn.ratio !== next.ratio
    || !isSameCamera(drawn.camera, next.camera)
    || !isSameSize(drawn.screen, next.screen)
    || drawn.mode !== next.mode;

  if (both) {
    return { content: true, client: true, overlay: true };
  }

  const grid = drawn.options.grid !== next.options.grid || (next.options.grid && drawn.options.gridSize !== next.options.gridSize);
  const rulers = drawn.options.rulers !== next.options.rulers || (next.options.rulers && drawn.rulerUnit !== next.rulerUnit);
  const cursor = next.options.rulers && (drawn.cursor?.x !== next.cursor?.x || drawn.cursor?.y !== next.cursor?.y);

  const hud = drawn.hud !== next.hud;
  const backdrop = !isSameBackground(drawn.background, next.background) || drawn.picture !== next.picture || hud;
  const content = drawn.document.textdraws !== next.document.textdraws || drawn.hidden !== next.hidden || drawn.layout !== next.layout || drawn.revision !== next.revision || backdrop;
  const framed = next.selection.length > 0 || next.hovered !== null || next.hoveredGroup !== null;
  const handles = (drawn.locked !== next.locked || drawn.hasHandles !== next.hasHandles) && next.selection.length > 0;
  const picked = drawn.selection !== next.selection || drawn.selectedGroups !== next.selectedGroups;
  const pointed = drawn.hovered !== next.hovered || drawn.hoveredGroup !== next.hoveredGroup;
  const frames = picked || pointed || handles || (content && framed);
  const outlines = content && next.mode === EViewMode.GAME;
  const guides = drawn.guides !== next.guides
    || drawn.guiding.selected !== next.guiding.selected
    || drawn.guiding.hovered !== next.guiding.hovered
    || drawn.guiding.moved !== next.guiding.moved;

  return { content, client: hud, overlay: guides || grid || rulers || cursor || frames || outlines || drawn.drag !== next.drag || drawn.distances !== next.distances || drawn.typing !== next.typing };
}
