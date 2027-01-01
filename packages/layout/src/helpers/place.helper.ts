import type { TNullable } from "@eoussama/core";

import type { IBox, IGlyphSet, ILine, IPlacedGlyph, IPlacedGlyphs, IPrint, IRectangle, ISpan, ITextExtent, ITextPlace, IWalk } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { CELL_WIDTH } from "@satd/fonts";

import { isFontBufferEmptied, writeFontBuffer } from "./buffer.helper.ts";
import { readCut } from "./pen.helper.ts";
import { getCopyDirections, printLine, toOrigins } from "./print.helper.ts";
import { createSpan, growSpan, toSpanRectangle } from "./rectangle.helper.ts";
import { getPixelsPerUnit, isOnScreen } from "./screen.helper.ts";
import { getGlyphShare, readGlyphs } from "./walk.helper.ts";



/**
 * @description
 * How many numbers the rectangle of a glyph takes: its left edge, its top, its right edge and its bottom
 */
const PLACE_SIZE = 4;

/**
 * @description
 * Pick some of the glyphs of a text
 *
 * @param glyphs - The glyphs
 * @param picked - The number of each glyph that is picked, in their order
 * @param ends - How many are picked once each print is drawn
 * @returns The glyphs that are picked
 */
function pickGlyphs(glyphs: IGlyphSet, picked: ReadonlyArray<number>, ends: ReadonlyArray<number>): IGlyphSet {
  const pick = <T>(items: ReadonlyArray<T>): Array<T> => picked.flatMap(index => items.slice(index, index + 1));

  return { cells: pick(glyphs.cells), textures: pick(glyphs.textures), shares: pick(glyphs.shares), colors: pick(glyphs.colors), ends };
}

/**
 * @description
 * Take the pen along each print of each line of a text where the text stands, rounded to 32 bits at every step
 * as printLine rounds it, and tell of each glyph the game draws. One the pen comes to off the screen is passed over.
 *
 * @param place - Where the text stands
 * @param walks - What the pen comes to along each line
 * @param onGlyph - Told the edges of the rectangle of each glyph, in pixels, and which of the glyphs of the text it is,
 * counted from 0 with the ones that are passed over
 * @param onEnd - Told that a print is done
 */
function walkGlyphs(place: ITextPlace, walks: ReadonlyArray<IWalk>, onGlyph: (left: number, top: number, right: number, bottom: number, index: number) => void, onEnd: () => void): void {
  const { state, lines } = place;
  const { screen } = state;
  const unit = getPixelsPerUnit(screen);
  const directions = getCopyDirections(state);
  const size = state.shadow === 0 ? state.outline : state.shadow;
  const across = Math.fround(unit.x * size);
  const down = Math.fround(unit.y * size);
  const width = Math.fround(state.scale.x * CELL_WIDTH);
  let reached = 0;

  for (const [index, line] of lines.entries()) {
    const steps = walks[index]?.steps ?? [];

    for (let print = 0; print <= directions.length; print++) {
      const direction = directions[print];
      const top = isDefined(direction) ? Math.fround(line.y + direction[1] * down) : line.y;
      let pen = isDefined(direction) ? Math.fround(line.x + direction[0] * across) : line.x;

      for (const { cell, height, advance } of steps) {
        if (cell !== null) {
          if (isOnScreen(pen, top, screen)) {
            onGlyph(pen, top, Math.fround(pen + width), Math.fround(top + height), reached);
          }

          reached++;
        }

        pen = Math.fround(pen + advance);
      }

      onEnd();
    }
  }
}

/**
 * @description
 * Place the glyphs of a text where it stands, which is done once for each place it stands at
 *
 * @param place - Where the text stands
 * @returns The glyphs, or null for a text that is printed line by line
 */
export function placeGlyphs(place: ITextPlace): TNullable<IPlacedGlyphs> {
  const { read, walks } = place;

  if (isNil(walks) || isDefined(place.placed)) {
    return place.placed;
  }

  const glyphs = readGlyphs(read, walks);
  const places = new Float32Array(glyphs.cells.length * PLACE_SIZE);
  const ends: Array<number> = [];

  // Which glyphs are left is noted from the first that is left out on: nearly every text is whole on the screen.
  let picked: TNullable<Array<number>> = null;
  let count = 0;

  walkGlyphs(place, walks, (left, top, right, bottom, index) => {
    const start = count * PLACE_SIZE;

    if (picked === null && index !== count) {
      picked = Array.from({ length: count }, (_, earlier) => earlier);
    }

    picked?.push(index);
    places[start] = left;
    places[start + 1] = top;
    places[start + 2] = right;
    places[start + 3] = bottom;
    count++;
  }, () => ends.push(count));

  place.placed = count === glyphs.cells.length
    ? { places, glyphs, runs: [] }
    : { places: places.slice(0, count * PLACE_SIZE), glyphs: pickGlyphs(glyphs, picked ?? Array.from({ length: count }, (_, earlier) => earlier), ends), runs: [] };

  return place.placed;
}

/**
 * @description
 * Tell of the prints of a text whether the game empties its font buffer right before it writes each
 *
 * @param place - Where the text stands
 * @param lines - Its lines, each with the font buffer as it finds it
 * @returns The answer for each print, in the order the game writes them
 */
export function findEmptied(place: ITextPlace, lines: ReadonlyArray<ILine>): Array<boolean> {
  const { sheet } = place.state;
  const copies = getCopyDirections(place.state).length;
  const emptied: Array<boolean> = [];

  for (const { buffer: found, size, bytes } of lines) {
    let buffer = found;

    for (let print = 0; print <= copies; print++) {
      emptied.push(isFontBufferEmptied(buffer, sheet, size));
      buffer = writeFontBuffer(buffer, sheet, size, bytes.length, print < copies);
    }
  }

  return emptied;
}

/**
 * @description
 * Read the rectangle of a glyph out of the numbers it is kept in
 *
 * @param places - The rectangles of some glyphs, four numbers for each
 * @param index - Which of the glyphs, counted from 0
 * @returns The rectangle, in pixels
 */
export function readPlace(places: Float32Array, index: number): IRectangle {
  const start = index * PLACE_SIZE;

  return { left: places[start] ?? 0, top: places[start + 1] ?? 0, right: places[start + 2] ?? 0, bottom: places[start + 3] ?? 0 };
}

/**
 * @description
 * List the prints of a text, each with a glyph for every one it draws. They are what printLine gives for its lines.
 *
 * @param place - Where the text stands
 * @param lines - Its lines, each with the font buffer as it finds it
 * @returns The prints, in the order the game writes them
 */
export function listPrints(place: ITextPlace, lines: ReadonlyArray<ILine>): Array<IPrint> {
  const { state } = place;
  const placed = placeGlyphs(place);
  const prints: Array<IPrint> = [];

  if (isNil(placed)) {
    return lines.flatMap((line, index) => printLine(state, line, index));
  }

  const { places, glyphs: { cells, textures, colors, ends } } = placed;
  const emptied = findEmptied(place, lines);
  let glyph = 0;

  for (const [line, origins] of lines.map(each => toOrigins(state, each)).entries()) {
    for (const [kind, x, y] of origins) {
      const glyphs: Array<IPlacedGlyph> = [];
      const end = ends[prints.length] ?? 0;

      for (; glyph < end; glyph++) {
        const texture = textures[glyph];

        if (isDefined(texture)) {
          glyphs.push({ rectangle: readPlace(places, glyph), cell: cells[glyph] ?? 0, texture, color: colors[glyph] ?? 0 });
        }
      }

      prints.push({ kind, line, x, y, glyphs, buttons: [], emptiesBuffer: emptied[prints.length] === true });
    }
  }

  return prints;
}

/**
 * @description
 * Add what the prints of a text draw to a span, the empty part of the cell of each glyph included
 *
 * @param span - The span, which is written over
 * @param prints - The prints
 */
function growByPrints(span: ISpan, prints: ReadonlyArray<IPrint>): void {
  for (const { rectangle: { left, top, right, bottom } } of prints.flatMap(print => [...print.glyphs, ...print.buttons])) {
    growSpan(span, left, top, right, bottom);
  }
}

/**
 * @description
 * Find the smallest rectangle that holds everything the game draws of a text, the empty part of the cell of each glyph included
 *
 * @param place - Where the text stands
 * @param box - The box of the text, or null when it has none
 * @returns The rectangle, or null when the game draws nothing
 */
export function getTextBounds(place: ITextPlace, box: TNullable<IBox>): TNullable<IRectangle> {
  const span = createSpan();
  const placed = placeGlyphs(place);

  if (isDefined(box)) {
    growSpan(span, box.rectangle.left, box.rectangle.top, box.rectangle.right, box.rectangle.bottom);
  }

  if (isNil(placed)) {
    growByPrints(span, listPrints(place, place.lines));
  }
  else {
    for (let start = 0; start < placed.places.length; start += PLACE_SIZE) {
      growSpan(span, placed.places[start] ?? 0, placed.places[start + 1] ?? 0, placed.places[start + 2] ?? 0, placed.places[start + 3] ?? 0);
    }
  }

  return toSpanRectangle(span);
}

/**
 * @description
 * Find what shows of a text: all of it, and each of its lines without the copies, with every glyph as wide as it is.
 * A glyph with no width, or with no height, shows nothing. It counts only where the text shows nothing else.
 * The glyphs are not kept: what is drawn in outline is framed and measured with every move of a drag, and has no use for them.
 * Of a line that goes past an edge of the screen it tells where the rest of it would be. Nearly every line is whole, and nothing is worked out for that.
 *
 * @param place - Where the text stands
 * @param box - The box of the text, or null when it has none
 * @returns What shows of it
 */
export function getTextExtent(place: ITextPlace, box: TNullable<IBox>): ITextExtent {
  const { read, state, walks, lines } = place;
  const { source, data } = state;
  const shown = createSpan();
  const flat = createSpan();
  const prints: Array<TNullable<IRectangle>> = [];
  const counts: Array<number> = [];
  let print = createSpan();
  let count = 0;

  const add = (left: number, top: number, right: number, bottom: number): void => {
    count++;
    growSpan(left !== right && top !== bottom ? shown : flat, left, top, right, bottom);
    growSpan(print, left, top, right, bottom);
  };

  const end = (): void => {
    prints.push(toSpanRectangle(print));
    counts.push(count);
    print = createSpan();
    count = 0;
  };

  if (isDefined(box)) {
    growSpan(shown, box.rectangle.left, box.rectangle.top, box.rectangle.right, box.rectangle.bottom);
  }

  if (isDefined(walks)) {
    const { shares } = readGlyphs(read, walks);

    walkGlyphs(place, walks, (left, top, right, bottom, index) => add(left, top, left + (right - left) * (shares[index] ?? 1), bottom), end);
  }
  else {
    for (const { glyphs, buttons } of listPrints(place, lines)) {
      for (const { cell, rectangle: { left, top, right, bottom } } of glyphs) {
        add(left, top, left + (right - left) * (isDefined(source) ? getGlyphShare(cell, source, data) : 1), bottom);
      }

      for (const { rectangle: { left, top, right, bottom } } of buttons) {
        add(left, top, right, bottom);
      }

      end();
    }
  }

  // The last print of a line is the line itself, after its copies.
  const size = getCopyDirections(state).length + 1;
  const ends = isDefined(walks) ? readGlyphs(read, walks).ends : null;

  const cuts = lines.map((line, index) => {
    const own = (index + 1) * size - 1;
    const isWhole = isDefined(ends) && counts[own] === (ends[own] ?? 0) - (ends[own - 1] ?? 0);

    return isWhole || counts[own] === 0 ? null : readCut(state, line);
  });

  return { bounds: toSpanRectangle(shown) ?? toSpanRectangle(flat), lines: prints.filter((_, index) => index % size === size - 1), cuts };
}
