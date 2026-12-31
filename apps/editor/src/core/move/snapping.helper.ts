import type { TNullable } from "@eoussama/core";
import type { IGroup, ITextDraw } from "@satd/model";
import type { IGuide, ISnapCandidate, ISnapOptions, ISnapTargets } from "@satd/snap";
import type { ICamera, IRect, ISize } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { ICanvasSettings } from "../types/settings.type.ts";
import type { IViewOptions } from "../types/view.type.ts";

import { createSnapTargets, EAxis, toFrameCandidates, toGuideCandidates, toRectCandidates } from "@satd/snap";
import { screenToWorldDistance } from "@satd/viewport";
import { ESnapTarget } from "../enums/snap-target.enum.ts";
import { getJointBounds, partByPiece } from "../textdraw/joint.helper.ts";
import { getScreenRect, getUnitSize } from "../view/units.helper.ts";



/**
 * @description
 * Check if two rectangles have a place in common, their edges included
 *
 * @param first - A rectangle
 * @param second - Another rectangle
 * @returns True if they touch or overlap, false otherwise
 */
export function isTouching(first: IRect, second: IRect): boolean {
  return first.x <= second.x + second.width
    && second.x <= first.x + first.width
    && first.y <= second.y + second.height
    && second.y <= first.y + first.height;
}

/**
 * @description
 * Drop from a rectangle the noise the game's 32-bit numbers leave in it: a hundred-thousandth of a pixel or so,
 * which nothing shows, and which would tell two edges apart that are on one line
 *
 * @param rect - The rectangle, in world units
 * @returns The rectangle, each of its edges on a thousandth of a pixel
 */
export function tidyRect(rect: IRect): IRect {
  const tidy = (value: number): number => Math.round(value * 1000) / 1000;
  const x = tidy(rect.x);
  const y = tidy(rect.y);

  return { x, y, width: tidy(rect.x + rect.width) - x, height: tidy(rect.y + rect.height) - y };
}

/**
 * @description
 * Check if any of a guide is in view, which runs across all there is
 *
 * @param guide - The guide, where it is in the world
 * @param view - The part of the world in view
 * @returns True if it is, false otherwise
 */
function isInView(guide: IGuide, view: IRect): boolean {
  const [start, size] = guide.axis === EAxis.X ? [view.x, view.width] : [view.y, view.height];

  return guide.position >= start && guide.position <= start + size;
}

/**
 * @description
 * Lay out what something that is dragged can catch on, by what the settings have it catch on: the guides, the edges and the middle
 * of the game's screen, and the sides and the middles of the other TextDraws, with which it can be evenly spaced too.
 * A group is one thing to be spaced with, and the frame around it is something to catch on beside the TextDraws in it.
 * What is ready-made has its frame alone, unless something in it is dragged.
 * Only the guides and the TextDraws in view are counted. Catching on something nobody sees would only look like a drag that sticks.
 *
 * @param layout - The layout of the document on the target screen
 * @param guides - The guides that show, in canvas units
 * @param things - The TextDraws that are shown and are not dragged themselves, those of a group that nothing dragged is in together
 * @param view - The part of the world in view
 * @param snapTargets - What the settings have things catch on
 * @param groups - The groups of the document, none unless given
 * @returns What there is to catch on, ready to be searched
 */
export function createTargets(layout: IScreenLayout, guides: ReadonlyArray<IGuide>, things: ReadonlyArray<ReadonlyArray<ITextDraw>>, view: IRect, snapTargets: ICanvasSettings["snapTargets"], groups: ReadonlyArray<IGroup> = []): ISnapTargets {
  const unit = getUnitSize(layout.screen);
  const candidates: Array<ISnapCandidate> = snapTargets[ESnapTarget.SCREEN] ? toFrameCandidates(getScreenRect(layout.screen)) : [];
  const neighbors: Array<IRect> = [];
  const toId = (textdraws: ReadonlyArray<ITextDraw>): string => textdraws.map(({ id }) => id).join(" ");
  const measure = (textdraws: ReadonlyArray<ITextDraw>): TNullable<IRect> => {
    const rect = getJointBounds(textdraws, layout, groups);

    return rect === null ? null : tidyRect(rect);
  };

  if (snapTargets[ESnapTarget.GUIDES]) {
    const placed = guides.map(guide => ({ ...guide, position: guide.position * unit[guide.axis] }));

    candidates.push(...toGuideCandidates(placed.filter(guide => isInView(guide, view))));
  }

  if (snapTargets[ESnapTarget.TEXTDRAWS]) {
    for (const thing of things) {
      const frame = measure(thing);
      const parts = partByPiece(thing, groups);

      if (frame === null || !isTouching(frame, view)) {
        continue;
      }

      for (const part of parts.length === 1 ? [] : parts) {
        const rect = measure(part);

        if (rect !== null && isTouching(rect, view)) {
          candidates.push(...toRectCandidates(rect, toId(part)));
        }
      }

      candidates.push(...toRectCandidates(frame, toId(thing)));
      neighbors.push(frame);
    }
  }

  return createSnapTargets(candidates, neighbors);
}

/**
 * @description
 * Tell how things catch, from the settings and the view as they are: from how near, which is a distance on the display
 * and so another one in the world at each zoom, and on the lines of the grid, while the grid shows.
 * A grid nobody sees pulls nothing.
 *
 * @param camera - The camera the document is looked at from
 * @param screen - The target screen, in pixels
 * @param options - The view options, which have the grid
 * @param canvas - How the canvas behaves, as the settings have it
 * @returns How near something has to come, and the grid if there is one to catch on
 */
export function getSnapOptions(camera: ICamera, screen: ISize, options: IViewOptions, canvas: ICanvasSettings): ISnapOptions {
  const unit = getUnitSize(screen);
  const threshold = screenToWorldDistance(camera, canvas.snapThreshold);

  if (!options.grid || !canvas.snapTargets[ESnapTarget.GRID]) {
    return { threshold };
  }

  return { threshold, grid: { size: { x: options.gridSize * unit.x, y: options.gridSize * unit.y }, origin: { x: 0, y: 0 } } };
}
