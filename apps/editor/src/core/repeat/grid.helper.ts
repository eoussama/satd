import type { TNullable } from "@eoussama/core";
import type { IDocument, IVector2, TScope } from "@satd/model";
import type { TAxis } from "@satd/snap";

import type { IDuplication } from "../types/duplication.type.ts";
import type { INumberLimits } from "../types/number.type.ts";
import type { IGrid, IGridExcess, IRepeated } from "../types/repeat.type.ts";

import { joinParts, t } from "@satd/language";
import { CANVAS_HEIGHT, CANVAS_WIDTH, EScope } from "@satd/model";
import { EAxis, tidy } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { DRAG_TOLERANCE } from "../consts/drag.const.ts";
import { GRID_COUNT_MAX, GRID_EXCESS, GRID_GAP_DECIMALS, GRID_GAP_MAX, GRID_STEP_MIN, START_GRID } from "../consts/repeat.const.ts";
import { SCOPE_LIMITS } from "../consts/scope.const.ts";
import { duplicateTextDraws } from "../document/document.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { toLead } from "../piece/lead.helper.ts";
import { clampNumber } from "../properties/number.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { holdNeat } from "../textdraw/neat.helper.ts";
import { getUnitSize, worldToCanvasRect } from "../view/units.helper.ts";



/*
 * The grid that something is repeated in. What is repeated is its first cell and stays where it is. The others follow to the right and down, row after row,
 * each as far from the one before as that is large, with the gap between them.
 */

/**
 * @description
 * Read what a grid is made of now: what is selected and shows, and the room it takes, which is all the game draws of it.
 * A hidden TextDraw is left out, since a copy of it would show up from nowhere.
 *
 * @returns What is repeated, or null when nothing that shows is selected
 */
export function readRepeated(): TNullable<IRepeated> {
  const { hidden, history, selectedGroups, selection } = useDocumentStore.getState();
  const { groups, textdraws } = history.present.state;
  const selected = new Set(selection);
  const repeated = textdraws.filter(({ id }) => selected.has(id) && !hidden.has(id));
  const layout = readScreenLayout();
  const bounds = getJointBounds(repeated, layout, groups);
  const [first] = repeated;

  if (bounds === null || first === undefined) {
    return null;
  }

  const count = (list: typeof textdraws): IRepeated["own"] => ({
    [EScope.GLOBAL]: list.filter(({ scope }) => scope === EScope.GLOBAL).length,
    [EScope.PLAYER]: list.filter(({ scope }) => scope === EScope.PLAYER).length,
  });
  const { x, y, width, height } = worldToCanvasRect(bounds, layout.screen);

  return {
    ids: repeated.map(({ id }) => id),
    selection,
    groups: selectedGroups,
    position: toLead(repeated, first, groups).position,
    start: { x, y },
    size: { x: width, y: height },
    unit: getUnitSize(layout.screen),
    own: count(repeated),
    total: count(textdraws),
  };
}

/**
 * @description
 * Count the cells of a grid
 *
 * @param grid - The grid
 * @returns How many there are, the one that is repeated among them
 */
export function countCells(grid: IGrid): number {
  return grid.columns * grid.rows;
}

/**
 * @description
 * Count the TextDraws in a grid
 *
 * @param grid - The grid
 * @param repeated - What is repeated in it
 * @returns How many there are, those that are repeated among them
 */
export function countGridTextDraws(grid: IGrid, repeated: IRepeated): number {
  return countCells(grid) * repeated.ids.length;
}

/**
 * @description
 * Find what a grid is too much of for a server, with all else there is in the document
 *
 * @param grid - The grid
 * @param repeated - What is repeated in it
 * @returns The scope there would be too many of and how many, or null when a server holds the grid. One that repeats nothing adds nothing.
 */
export function findExcess(grid: IGrid, repeated: IRepeated): TNullable<IGridExcess> {
  const added = countCells(grid) - 1;
  const excess = [EScope.GLOBAL, EScope.PLAYER]
    .map((scope: TScope) => ({ scope, count: repeated.total[scope] + repeated.own[scope] * added }))
    .find(({ scope, count }) => repeated.own[scope] * added > 0 && count > SCOPE_LIMITS[scope]);

  return excess ?? null;
}

/**
 * @description
 * Say how many there are in a grid, or what keeps it from being made
 *
 * @param grid - The grid
 * @param repeated - What is repeated in it
 * @returns The sentence
 */
export function describeGrid(grid: IGrid, repeated: IRepeated): string {
  const excess = findExcess(grid, repeated);
  const textdraws = countGridTextDraws(grid, repeated);

  return excess === null
    ? joinParts([t("repeat.countInAll", { count: countCells(grid) }), t("common.textdraws", { count: textdraws })])
    : GRID_EXCESS[excess.scope](excess.count, SCOPE_LIMITS[excess.scope]);
}

/**
 * @description
 * Tell what a gap of a grid is kept within: so wide that none hides the one before it whole, and no wider than the canvas
 *
 * @param repeated - What is repeated
 * @param axis - The axis of the gap
 * @returns The limits, in canvas units
 */
export function getGapLimits(repeated: IRepeated, axis: TAxis): INumberLimits & { readonly min: number; readonly max: number } {
  const scale = 10 ** GRID_GAP_DECIMALS;

  return { min: Math.ceil(tidy((GRID_STEP_MIN - repeated.size[axis]) * scale)) / scale + 0, max: GRID_GAP_MAX[axis] };
}

/**
 * @description
 * Bring the numbers of a grid within what they can be
 *
 * @param grid - The numbers
 * @param repeated - What is repeated in the grid
 * @returns The numbers of a grid
 */
export function holdGrid(grid: IGrid, repeated: IRepeated): IGrid {
  const limits = { min: 1, max: GRID_COUNT_MAX, integer: true };
  const toGap = (axis: TAxis): number => clampNumber(Number(tidy(grid.gap[axis]).toFixed(GRID_GAP_DECIMALS)), getGapLimits(repeated, axis));

  return { columns: clampNumber(grid.columns, limits), rows: clampNumber(grid.rows, limits), gap: { x: toGap(EAxis.X), y: toGap(EAxis.Y) } };
}

/**
 * @description
 * Tell the numbers a grid starts with: those that were used last, or as many columns and rows as are usual, or as the screen has room for
 * from where it begins when that is fewer, and no more than a server holds
 *
 * @param repeated - What is repeated in the grid
 * @param used - The numbers that were used last, or null when none were
 * @returns The numbers
 */
export function toStartGrid(repeated: IRepeated, used: TNullable<IGrid>): IGrid {
  if (used !== null) {
    return holdGrid(used, repeated);
  }

  const { columns, gap, rows } = START_GRID;
  const { size, start } = repeated;
  const toFit = (axis: TAxis, end: number, most: number): number => Math.min(most, Math.max(1, Math.floor(tidy((end - start[axis] + gap[axis]) / (size[axis] + gap[axis])))));
  let grid: IGrid = holdGrid({ columns: toFit(EAxis.X, CANVAS_WIDTH, columns), rows: toFit(EAxis.Y, CANVAS_HEIGHT, rows), gap }, repeated);

  while (findExcess(grid, repeated) !== null) {
    grid = grid.rows > 1 ? { ...grid, rows: grid.rows - 1 } : { ...grid, columns: grid.columns - 1 };
  }

  return grid;
}

/**
 * @description
 * Tell how far each copy of a grid is from what is repeated, row after row from the left. It is worked out from the whole distance and not from the copy before,
 * so that nothing adds up over a long row, and made neat for the first TextDraw of the copy: all of it goes as far.
 *
 * @param grid - The grid
 * @param repeated - What is repeated in it
 * @returns The distances, in canvas units, without that of the first cell, which is none
 */
export function toGridOffsets(grid: IGrid, repeated: IRepeated): ReadonlyArray<IVector2> {
  const { position, size, unit } = repeated;
  const toOffset = (axis: TAxis, place: number): number => {
    const from = position[axis];

    return holdNeat(from + place * (size[axis] + grid.gap[axis]), from, DRAG_TOLERANCE / unit[axis]) - from;
  };
  const across = Array.from({ length: grid.columns }, (_, column) => toOffset(EAxis.X, column));
  const down = Array.from({ length: grid.rows }, (_, row) => toOffset(EAxis.Y, row));

  return down.flatMap(y => across.map(x => ({ x, y }))).slice(1);
}

/**
 * @description
 * Repeat something of a document in a grid
 *
 * @param document - The document, without the copies
 * @param grid - The grid, which a server holds
 * @param repeated - What is repeated in it
 * @returns The document with the copies, which come right after what is repeated: the first row from the left first
 */
export function repeatInGrid(document: IDocument, grid: IGrid, repeated: IRepeated): IDuplication {
  return duplicateTextDraws(document, repeated.ids, toGridOffsets(grid, repeated), repeated.groups);
}

/**
 * @description
 * Tell of a grid that was kept
 *
 * @param grid - The grid
 * @returns The sentence a screen reader is told
 */
export function describeKept(grid: IGrid): string {
  const { columns, rows } = grid;

  return t("repeat.repeatedInColumnsAndRows", { columns: t("common.columns", { count: columns }), rows: t("common.rows", { count: rows }), count: countCells(grid) });
}
