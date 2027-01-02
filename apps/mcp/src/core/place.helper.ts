import type { TNullable } from "@eoussama/core";
import type { IRectangle } from "@satd/layout";
import type { IDocument } from "@satd/model";
import type { IPart } from "@satd/picture";

import type { IArea, IGameSource, IPlaced, ISize, ISurface } from "../types/index.ts";

import { CELL_HEIGHT, decodeText, LETTER_ROWS } from "@satd/fonts";
import { ELayoutKind, normalizeRectangle } from "@satd/layout";
import { CANVAS_HEIGHT, CANVAS_WIDTH, EPieceKind, EPieceSetting, isTextFont, readHolders } from "@satd/model";
import { layScreen } from "./paint.helper.ts";



/**
 * @description
 * The screen things are measured on unless another is given, in pixels: one in the middle of those people have
 */
const USUAL: ISize = { width: 1920, height: 1080 };

/**
 * @description
 * The letters that go below the line
 */
const BELOW = /[gjpqy,;]/;

/**
 * @description
 * The kinds of ready-made things that have something laid on them, with what sets their color
 */
const SURFACE_PIECES: ReadonlyMap<string, keyof typeof EPieceSetting> = new Map([[EPieceKind.PANEL, "COLOR"], [EPieceKind.BUTTON, "COLOR"], [EPieceKind.WINDOW, "COLOR"]]);

/**
 * @description
 * Tell a rectangle of the layout in the units of the canvas
 *
 * @param rectangle - The rectangle, in pixels, or null
 * @param screen - The screen it was laid out for, in pixels
 * @returns The same as an area, or null
 */
function toArea(rectangle: TNullable<IRectangle>, screen: ISize): TNullable<IArea> {
  if (rectangle === null) {
    return null;
  }

  const { bottom, left, right, top } = normalizeRectangle(rectangle);

  const [across, down] = [screen.width / CANVAS_WIDTH, screen.height / CANVAS_HEIGHT];

  return { x: left / across, y: top / down, width: (right - left) / across, height: (bottom - top) / down };
}

/**
 * @description
 * Tell where a part of the canvas is in a picture of it
 *
 * @param area - The part, in units of the canvas
 * @param shown - What of the canvas the picture is of
 * @param picture - The picture
 * @param room - How many pixels are added all around it
 * @param least - How many pixels wide and high it has to be, as many as it takes for a pattern unless given
 * @returns The part in whole pixels, as far as it is in the picture, or null where nothing of it is
 */
export function toSpot(area: IArea, shown: IArea, picture: ISize, room: number, least: number = 3): TNullable<IPart> {
  const [across, down] = [picture.width / shown.width, picture.height / shown.height];
  const x = Math.max(0, Math.floor((area.x - shown.x) * across) - room);
  const y = Math.max(0, Math.floor((area.y - shown.y) * down) - room);
  const width = Math.min(picture.width, Math.ceil((area.x + area.width - shown.x) * across) + room) - x;
  const height = Math.min(picture.height, Math.ceil((area.y + area.height - shown.y) * down) + room) - y;

  return width < least || height < least ? null : { x, y, width, height };
}

/**
 * @description
 * Tell where everything of a screen is, in the order it is drawn: what comes later lies over what comes before
 *
 * @param document - The screen
 * @param game - What the server draws with, which says how wide the letters are
 * @param screen - The screen of the player, in pixels: the game leaves a few of those around a text, whatever a unit is worth
 * @returns The TextDraws with their places
 */
export function placeAll(document: IDocument, game: IGameSource, screen: ISize = USUAL): ReadonlyArray<IPlaced> {
  const { layouts, textdraws } = layScreen(document, game, screen);
  const toPlace = (rectangle: TNullable<IRectangle>): TNullable<IArea> => toArea(rectangle, screen);

  return textdraws.map(({ textdraw }): IPlaced => {
    const layout = layouts.get(textdraw.id) ?? null;

    // The client makes nothing of a text that is too long, or of a picture past the last it has room for. What is wrong with it is told by itself, and not that it is elsewhere.
    if (layout === null) {
      return { textdraw, letters: null, isLost: false, surface: null, fill: 0, bounds: null, clickable: null };
    }

    const clickable = textdraw.selectable ? toPlace(layout.clickArea) : null;

    if (layout.kind === ELayoutKind.TEXT) {
      const { box, extent } = layout;
      const hasLetters = layout.lines.some(({ bytes }) => bytes.some(byte => byte !== 32 && byte !== 95));
      // Of a line that goes past an edge of the screen the game draws what is on it. Here it is as long as it is written.
      const lines = extent.lines.flatMap((line, index) => {
        const { bottom, left, right, top } = line === null ? { bottom: 0, left: 0, right: 0, top: 0 } : normalizeRectangle(line);
        const pens = extent.cuts[index]?.pens ?? [];

        return line === null ? [] : [{ top, bottom, left: Math.min(left, ...pens), right: Math.max(right, ...pens), bytes: layout.lines[index]?.bytes ?? [] }];
      });
      // A line is as high as the cell a letter is cut from, and a letter leaves a part of that free above and below it.
      const [first, last] = [lines[0], lines.at(-1)];
      const rows = LETTER_ROWS[isTextFont(textdraw.font) ? textdraw.font : 1];
      const end = textdraw.font !== 2 && BELOW.test(decodeText(last?.bytes ?? []).replaceAll(/~[^~]*~/g, "")) ? rows.below : rows.base;
      const letters = first === undefined || last === undefined
        ? null
        : toPlace({
            left: Math.min(...lines.map(({ left }) => left)),
            top: first.top + (first.bottom - first.top) * rows.top / CELL_HEIGHT,
            right: Math.max(...lines.map(({ right }) => right)),
            bottom: last.top + (last.bottom - last.top) * end / CELL_HEIGHT,
          });

      return { textdraw, letters, isLost: hasLetters && letters === null, surface: toPlace(box?.rectangle ?? null), fill: textdraw.boxColor, bounds: toPlace(layout.bounds), clickable };
    }

    const bounds = toPlace(layout.rectangle);
    const isPlain = layout.kind === ELayoutKind.SPRITE && /^ld_spac:white$/i.test(textdraw.text);

    return { textdraw, letters: null, isLost: false, surface: isPlain ? bounds : null, fill: textdraw.color, bounds, clickable };
  });
}

/**
 * @description
 * List what other things of a screen are laid on
 *
 * @param document - The screen
 * @param placed - Its TextDraws with their places
 * @returns The surfaces. What comes ready-made is one, and none of what it is made of is one by itself.
 */
export function listSurfaces(document: IDocument, placed: ReadonlyArray<IPlaced>): ReadonlyArray<ISurface> {
  const holders = readHolders(document.groups);
  const pieces = document.groups.flatMap(({ id, name, piece }): Array<ISurface> => {
    const setting = piece === undefined ? undefined : SURFACE_PIECES.get(piece.kind);
    const parts = new Set(document.textdraws.filter(({ group, part }) => part !== undefined && group !== null && holders.get(group) === id).map(textdraw => textdraw.id));

    return piece === undefined || setting === undefined || parts.size === 0
      ? []
      : [{ name: name || id, area: { x: piece.place.x, y: piece.place.y, width: piece.size.x, height: piece.size.y }, fill: Number(piece.values[EPieceSetting[setting]] ?? 0), parts, order: placed.findIndex(({ textdraw }) => parts.has(textdraw.id)) }];
  });
  const made = new Set(document.textdraws.filter(({ group, part }) => part !== undefined && group !== null && holders.has(group)).map(({ id }) => id));
  const plain = placed.flatMap(({ fill, surface, textdraw }, order): Array<ISurface> => surface === null || made.has(textdraw.id) ? [] : [{ name: textdraw.name, area: surface, fill, parts: new Set([textdraw.id]), order }]);

  return [...pieces, ...plain];
}

/**
 * @description
 * Tell the area two areas share
 *
 * @param first - The one
 * @param second - The other
 * @returns What they share, which is as wide and as high as nothing where they do not meet
 */
export function shareArea(first: IArea, second: IArea): IArea {
  const [x, y] = [Math.max(first.x, second.x), Math.max(first.y, second.y)];

  return { x, y, width: Math.max(0, Math.min(first.x + first.width, second.x + second.width) - x), height: Math.max(0, Math.min(first.y + first.height, second.y + second.height) - y) };
}
