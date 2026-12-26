import type { TNullable } from "@eoussama/core";
import type { IGuide, TAxis } from "@satd/snap";
import type { ICamera, IPoint, ISize } from "@satd/viewport";

import type { TViewMode } from "../enums/view-mode.enum.ts";
import type { IGuidePlace } from "../types/guide.type.ts";
import type { ISnapping } from "../types/move.type.ts";
import type { IViewOptions } from "../types/view.type.ts";

import { EAxis, snapMove } from "@satd/snap";
import { DRAG_TOLERANCE } from "../consts/drag.const.ts";
import { keepAxis } from "../move/move.helper.ts";
import { getShownRect } from "../stage/handle.helper.ts";
import { toNeat } from "../textdraw/neat.helper.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { clampGuide } from "./guide.helper.ts";



/**
 * @description
 * Tell where in the world the line of a guide is drawn. In the game view that is where the game starts to fill the pixels of something
 * whose edge is there, which is where the frames are, so that the two lie on one another at any zoom.
 *
 * @param guide - The guide, in canvas units
 * @param screen - The target screen, in pixels
 * @param mode - The view the TextDraws are shown in
 * @returns The place on the axis of the guide, in world units
 */
export function getShownPlace(guide: Pick<IGuide, "axis" | "position">, screen: ISize, mode: TViewMode): number {
  const place = guide.position * getUnitSize(screen)[guide.axis];

  return getShownRect({ x: place, y: place, width: 0, height: 0 }, mode)[guide.axis];
}

/**
 * @description
 * Work out where a drag takes a guide.
 *
 * - Where it comes near something to catch on it goes right there, whatever the number that makes. Otherwise it goes to the nearest whole unit.
 * - While it catches on nothing it is where the pointer is, with no more decimals than the pixels of the display tell apart.
 *
 * @param axis - The axis the guide is on
 * @param point - Where the pointer is, in world units
 * @param snapping - What it can catch on, or null while it catches on nothing
 * @param screen - The target screen, in pixels
 * @param camera - The camera the document is looked at from
 * @returns The place, and what to draw to show what it caught on
 */
export function findGuidePlace(axis: TAxis, point: IPoint, snapping: TNullable<ISnapping>, screen: ISize, camera: ICamera): IGuidePlace {
  const unit = getUnitSize(screen)[axis];

  if (snapping === null) {
    return { position: clampGuide(toNeat(point[axis] / unit, 0.5 / (unit * camera.zoom))), guides: null };
  }

  const { targets, options } = keepAxis(snapping, axis);
  // It has no size to be evenly spaced with anything.
  const { rect, lines } = snapMove({ x: point.x, y: point.y, width: 0, height: 0 }, { ...targets, neighbors: { x: [], y: [] } }, options);

  if (lines.length === 0 && options.grid === undefined) {
    return { position: clampGuide(Math.round(point[axis] / unit)), guides: null };
  }

  return { position: clampGuide(toNeat(rect[axis] / unit, DRAG_TOLERANCE / unit)), guides: lines.length === 0 ? null : { lines, gaps: [] } };
}

/**
 * @description
 * Check if a guide is gone once it is let go of at a place: over the ruler it comes from, or off the canvas.
 * The other ruler only runs along it, and it is let go of there as anywhere else.
 *
 * @param axis - The axis the guide is on
 * @param place - The place, in CSS pixels from the corner of the stage
 * @param stage - The size of the stage, in CSS pixels
 * @param options - The view options, which say whether the rulers are shown
 * @returns True if it is, false otherwise
 */
export function isGuideLost(axis: TAxis, place: IPoint, stage: ISize, options: IViewOptions): boolean {
  return place.x < 0 || place.y < 0 || place.x >= stage.width || place.y >= stage.height || place[axis] < getRulerInsets(options)[axis];
}

/**
 * @description
 * Tell which guides come out of the ruler at a place of the stage: upright ones out of the one at the left, and level ones out of the one at the top.
 * The corner where the two meet is of neither.
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 * @param options - The view options, which say whether the rulers are shown
 * @param slack - How far past its edge a ruler is still taken, in CSS pixels, which is not at all unless given
 * @returns The axis the guides are on, or null when there is no ruler there
 */
export function findRuler(place: IPoint, options: IViewOptions, slack: number = 0): TNullable<TAxis> {
  const insets = getRulerInsets(options);
  const [isAcross, isDown] = [place.x < insets.x, place.y < insets.y];

  if (!options.rulers || isAcross || isDown) {
    return isAcross === isDown ? null : isDown ? EAxis.Y : EAxis.X;
  }

  return place.y < insets.y + slack ? EAxis.Y : place.x < insets.x + slack ? EAxis.X : null;
}
