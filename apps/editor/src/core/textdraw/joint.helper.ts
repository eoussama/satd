import type { TNullable } from "@eoussama/core";
import type { IGroup, ITextDraw, TOwnField } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";

import { EOwnField, isSpriteFont, isTextFont, readHolders } from "@satd/model";
import { DISC_SPRITE, FLAT_SPRITE } from "@satd/piece";
import { getBounds } from "@satd/snap";
import { getUnitSize } from "../view/units.helper.ts";
import { getTextDrawBounds } from "./bounds.helper.ts";



/*
 * The rectangle around several TextDraws. It is that around all the game draws of each, but for two things that are not meant as an edge:
 *
 * - The text of something ready-made has no say in how large that is. A label that is longer than its button is no part of its frame,
 *   or the button could never be made as wide as the label. It counts like anything else once it was put elsewhere or given other letters by hand.
 * - A disc that rounds the corner of plain rectangles reaches up to half a pixel past their edges, for the two to look like one edge (@satd/piece).
 *   The edge is where the rectangles have it, so that something that was put at 248 is at 248.
 */

/**
 * @description
 * How far a disc can reach past the edges it goes with, in canvas units: half a pixel of the smallest screen there is
 */
export const DISC_REACH = 0.51;

/**
 * @description
 * What has a text count for how large something ready-made is, once it was changed by hand
 */
const PLACED: ReadonlyArray<TOwnField> = [EOwnField.POSITION, EOwnField.LETTER_SIZE, EOwnField.TEXT_SIZE, EOwnField.FONT];

/**
 * @description
 * Check if a TextDraw is a sprite the editor makes shapes of
 *
 * @param textdraw - The TextDraw
 * @param sprite - The sprite
 * @returns True if it is, however its name is written, false otherwise
 */
function isSprite(textdraw: ITextDraw, sprite: string): boolean {
  return isSpriteFont(textdraw.font) && textdraw.text.length === sprite.length && textdraw.text.toLowerCase() === sprite.toLowerCase();
}

/**
 * @description
 * List those of some TextDraws that say how large they are together
 *
 * @param textdraws - The TextDraws
 * @param groups - The groups of the document they are of
 * @returns All but the texts of what is ready-made, or all where there is nothing else
 */
export function listFraming(textdraws: ReadonlyArray<ITextDraw>, groups: ReadonlyArray<IGroup>): ReadonlyArray<ITextDraw> {
  const pieces = new Set(groups.filter(({ piece }) => piece !== undefined).map(({ id }) => id));

  if (pieces.size === 0) {
    return textdraws;
  }

  const holders = readHolders(groups);
  const framing = textdraws.filter(({ font, group, own, part }) => part === undefined || group === null || !isTextFont(font) || !pieces.has(holders.get(group) ?? "") || PLACED.some(field => own?.includes(field)));

  return framing.length === 0 || framing.length === textdraws.length ? textdraws : framing;
}

/**
 * @description
 * Tell apart what there is to catch on of TextDraws that stand together: each by itself, but for what is ready-made, all of which is one thing.
 * Nobody sees where the rectangles of a panel end, or means the edge of one step of a ring.
 *
 * @param textdraws - The TextDraws
 * @param groups - The groups of the document they are of
 * @returns The TextDraws of each thing
 */
export function partByPiece(textdraws: ReadonlyArray<ITextDraw>, groups: ReadonlyArray<IGroup>): ReadonlyArray<ReadonlyArray<ITextDraw>> {
  const pieces = new Set(groups.filter(({ piece }) => piece !== undefined).map(({ id }) => id));

  if (textdraws.length < 2 || pieces.size === 0) {
    return textdraws.map(textdraw => [textdraw]);
  }

  const holders = readHolders(groups);
  const things = new Map<ITextDraw | string, Array<ITextDraw>>();

  for (const textdraw of textdraws) {
    const holder = textdraw.part === undefined || textdraw.group === null ? undefined : holders.get(textdraw.group);
    const key = holder !== undefined && pieces.has(holder) ? holder : textdraw;

    things.set(key, [...things.get(key) ?? [], textdraw]);
  }

  return [...things.values()];
}

/**
 * @description
 * Bring the edges of a disc back to those of the rectangles it goes with, where it reaches only a hair past them
 *
 * @param disc - The rectangle of the disc
 * @param edges - The rectangle around the plain ones
 * @param reach - How far it can reach past them on each axis
 * @returns The rectangle of the disc with that
 */
function holdDisc(disc: IRect, edges: IRect, reach: Readonly<Record<"x" | "y", number>>): IRect {
  const near = (own: number, other: number, most: number): number => own < other && other - own < most ? other : own;
  const [x, y] = [near(disc.x, edges.x, reach.x), near(disc.y, edges.y, reach.y)];
  const right = -near(-(disc.x + disc.width), -(edges.x + edges.width), reach.x);
  const bottom = -near(-(disc.y + disc.height), -(edges.y + edges.height), reach.y);

  return { x, y, width: right - x, height: bottom - y };
}

/**
 * @description
 * Find the rectangle around several TextDraws on the target screen, in world units. Whatever asks how large more than one of them is asks it here.
 *
 * @param textdraws - The TextDraws
 * @param layout - The layout of the document on the target screen
 * @param groups - The groups of the document they are of
 * @returns The rectangle, or null when there are none
 */
export function getJointBounds(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout, groups: ReadonlyArray<IGroup>): TNullable<IRect> {
  const [first] = textdraws;

  if (first !== undefined && textdraws.length === 1) {
    return getTextDrawBounds(first, layout);
  }

  const framing = listFraming(textdraws, groups);
  const rects = framing.map(textdraw => getTextDrawBounds(textdraw, layout));

  if (framing.length < 2 || !framing.some(textdraw => isSprite(textdraw, DISC_SPRITE))) {
    return getBounds(rects);
  }

  const unit = getUnitSize(layout.screen);
  const reach = { x: unit.x * DISC_REACH, y: unit.y * DISC_REACH };
  const flats = new Map<TNullable<string>, Array<IRect>>();

  framing.forEach((textdraw, index) => {
    const rect = rects[index];

    if (rect !== undefined && isSprite(textdraw, FLAT_SPRITE)) {
      flats.set(textdraw.group, [...flats.get(textdraw.group) ?? [], rect]);
    }
  });

  const edges = new Map(Array.from(flats, ([group, list]) => [group, getBounds(list)]));

  return getBounds(rects.map((rect, index) => {
    const textdraw = framing[index];
    const around = textdraw !== undefined && isSprite(textdraw, DISC_SPRITE) ? edges.get(textdraw.group) ?? null : null;

    return around === null ? rect : holdDisc(rect, around, reach);
  }));
}
