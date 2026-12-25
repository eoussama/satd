import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TAlignment } from "@satd/model";

import type { IContentFrame } from "../types/frame.type.ts";
import type { IContentPainter } from "../types/painter.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { invariant } from "@eoussama/core";
import { EAlignment, isTextFont } from "@satd/model";
import { snapCamera, worldToDevicePixel, worldToDevicePixelRect } from "@satd/viewport";
import { OUTLINE_MIN_NAME_ROOM, OUTLINE_MIN_TEXT, OUTLINE_TEXT_FILL, STAGE_LABEL_GAP, STAGE_LABEL_TEXT, STAGE_SMALL_TEXT } from "../consts/stage.const.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { formatScreen, getScreenShape } from "../view/screen.helper.ts";
import { getScreenRect, getUnitSize } from "../view/units.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * What the painter keeps of a TextDraw from one frame to the next, so that a frame has only to place it.
 * A TextDraw never changes: one that is edited is another TextDraw, and is read afresh.
 */
interface IOutline {

  /**
   * @description
   * The name of the TextDraw
   */
  readonly name: string;

  /**
   * @description
   * The left of its rectangle, in canvas units
   */
  readonly left: number;

  /**
   * @description
   * The top of its rectangle, in canvas units
   */
  readonly top: number;

  /**
   * @description
   * The right of its rectangle, in canvas units
   */
  readonly right: number;

  /**
   * @description
   * The bottom of its rectangle, in canvas units
   */
  readonly bottom: number;

  /**
   * @description
   * The lines its text breaks into, or null for a picture: a sprite or a model preview
   */
  readonly lines: TNullable<ReadonlyArray<string>>;

  /**
   * @description
   * The side its text is set on, as a canvas names it
   */
  readonly align: CanvasTextAlign;

  /**
   * @description
   * How wide its widest line is in the interface font, as a multiple of the size the line is set at
   */
  readonly lineWidth: number;

  /**
   * @description
   * How wide its name is in the interface font, as a multiple of the size it is set at
   */
  readonly nameWidth: number;

  /**
   * @description
   * The room its name was last shortened for, as a multiple of the size it is set at, or -1 when it never was
   */
  shortenedFor: number;

  /**
   * @description
   * Its name as shortened for that room
   */
  shortened: string;
}

/**
 * @description
 * The token at which the game always breaks a line of text
 */
const LINE_BREAK = "~n~";

/**
 * @description
 * What ends a name that is too long for the room it has
 */
const ELLIPSIS = "…";

/**
 * @description
 * The size letters are measured at, in pixels. It is large, so that what a display rounds of a letter's width
 * is a small part of it.
 */
const MEASURE_SIZE = 100;

/**
 * @description
 * How opaque the diagonals of a picture are, which are quieter than its rectangle
 */
const CROSS_ALPHA = 0.5;

/**
 * @description
 * How many TextDraws the painter has room to place at first. The room doubles whenever a frame shows more.
 */
const INITIAL_ROOM = 256;

/**
 * @description
 * The side a canvas sets text on for each alignment of a TextDraw
 */
const ALIGNS: Record<TAlignment, CanvasTextAlign> = {
  [EAlignment.LEFT]: "left",
  [EAlignment.CENTER]: "center",
  [EAlignment.RIGHT]: "right",
};

/**
 * @description
 * Create the painter of the outline view, which draws the document without the game's fonts or textures:
 * the view the editor shows while it has none of them. It paints what surrounds the game's screen, the screen itself
 * as the black rectangle it is, with a thin frame and a label that says its resolution and its shape,
 * and every TextDraw of the document as a labeled wireframe: its rectangle, its name over the corner of it,
 * and inside it its text in the interface font, or the two diagonals of a picture.
 *
 * A TextDraw's rectangle comes from the one place the editor takes it from, getTextDrawBounds, and is as exact as that is.
 *
 * A frame is painted in a time that does not grow with what it took to work out. The rectangle, the lines and the widths
 * of a TextDraw are worked out once and kept for as long as the TextDraw lives. One that is nowhere on the canvas is skipped,
 * and so is one that is hidden in the editor.
 * What is on it is painted kind by kind, the rectangles, then the diagonals, then the texts, then the names,
 * each in the order of the document, so that the canvas is told its color and its font once for all of a kind.
 * The letters are measured once each, and the painter keeps them: one made before the interface font arrived
 * has measured another font, and is to be made anew.
 * So is one whose TextDraws would be given other rectangles than it kept: today getTextDrawBounds answers
 * from the TextDraw alone, and what takes its place may answer from what is loaded besides.
 *
 * @param canvas - The canvas to paint on, which no other painter draws on
 * @param theme - The theme of the stage
 * @returns The painter
 */
export function createOutlinePainter(canvas: HTMLCanvasElement, theme: IStageTheme): IContentPainter {
  // The content covers the whole canvas, so the canvas needs no transparency of its own.
  const context = canvas.getContext("2d", { alpha: false });

  invariant(context, "The browser gave the stage no 2D context to paint the content on");

  const outlines = new WeakMap<ITextDraw, IOutline>();
  const textAdvances = new Map<string, number>();
  const nameAdvances = new Map<string, number>();
  const textFont = `${MEASURE_SIZE}px ${theme.font}`;
  const nameFont = `500 ${MEASURE_SIZE}px ${theme.font}`;

  // The TextDraws a frame shows and where: four numbers for each, its left, top, width and height in device pixels.
  // Both are written over by every frame and never made again, so that a frame leaves nothing behind to collect.
  const shown: Array<IOutline> = [];
  let rects = new Float64Array(INITIAL_ROOM * 4);

  /**
   * @description
   * Measure how wide a string is in the interface font, as a multiple of the size it is set at.
   * Each letter is measured once and its width kept, and a string is as wide as its letters together:
   * what the font draws closer or further apart than that is less than a letter.
   *
   * @param text - The string to measure
   * @param font - The font to measure a letter in, at MEASURE_SIZE
   * @param advances - The widths of the letters already measured in that font
   * @returns The width of the string, where 1 is the size of the font
   */
  const measure = (text: string, font: string, advances: Map<string, number>): number => {
    let width = 0;

    for (const letter of text) {
      let advance = advances.get(letter);

      if (advance === undefined) {
        context.font = font;
        advance = context.measureText(letter).width / MEASURE_SIZE;
        advances.set(letter, advance);
      }

      width += advance;
    }

    return width;
  };

  /**
   * @description
   * Read what the painter keeps of a TextDraw, working it out the first time the TextDraw is seen
   *
   * @param textdraw - The TextDraw
   * @returns Its rectangle, its lines and its widths
   */
  const read = (textdraw: ITextDraw): IOutline => {
    const kept = outlines.get(textdraw);

    if (kept !== undefined) {
      return kept;
    }

    const bounds = getTextDrawBounds(textdraw);
    const lines = isTextFont(textdraw.font) ? textdraw.text.split(LINE_BREAK) : null;
    const outline: IOutline = {
      name: textdraw.name,
      left: Math.min(bounds.x, bounds.x + bounds.width),
      top: Math.min(bounds.y, bounds.y + bounds.height),
      right: Math.max(bounds.x, bounds.x + bounds.width),
      bottom: Math.max(bounds.y, bounds.y + bounds.height),
      lines,
      align: ALIGNS[textdraw.alignment],
      lineWidth: lines === null ? 0 : Math.max(...lines.map(line => measure(line, textFont, textAdvances))),
      nameWidth: measure(textdraw.name, nameFont, nameAdvances),
      shortenedFor: -1,
      shortened: "",
    };

    outlines.set(textdraw, outline);

    return outline;
  };

  /**
   * @description
   * Shorten the name of a TextDraw to the room it has: as many of its letters as fit before an ellipsis,
   * so that the names of neighbors never run into each other. The answer is kept for as long as the room stays.
   *
   * @param outline - What is kept of the TextDraw
   * @param room - The room the name has, as a multiple of the size it is set at
   * @param ellipsis - How wide the ellipsis is, as a multiple of that size
   * @returns The shortened name, which is empty when not one letter fits
   */
  const shorten = (outline: IOutline, room: number, ellipsis: number): string => {
    if (outline.shortenedFor !== room) {
      let width = ellipsis;
      let end = 0;

      for (const letter of outline.name) {
        width += nameAdvances.get(letter) ?? 0;

        if (width > room) {
          break;
        }

        end += letter.length;
      }

      outline.shortenedFor = room;
      outline.shortened = end === 0 ? "" : `${outline.name.slice(0, end)}${ELLIPSIS}`;
    }

    return outline.shortened;
  };

  /**
   * @description
   * Find the TextDraws of a frame that are on the canvas and where, each of its edges on the edge of a device pixel.
   * They are left in `shown` and `rects`, in the order of the document.
   *
   * @param frame - The frame being painted
   * @returns How many TextDraws the frame shows
   */
  const place = (frame: IContentFrame): number => {
    const { pixels, ratio, screen } = frame;
    const camera = snapCamera(frame.camera, ratio);
    const unit = getUnitSize(screen);
    const line = getLineWidth(ratio);
    const label = toDevicePixels(STAGE_SMALL_TEXT + STAGE_LABEL_GAP, ratio);
    let count = 0;

    for (const textdraw of frame.document.textdraws) {
      // One that is hidden in the editor is not drawn, though the game would draw it.
      if (frame.hidden.has(textdraw.id)) {
        continue;
      }

      const outline = read(textdraw);
      const { x, y } = worldToDevicePixel(camera, ratio, { x: outline.left * unit.x, y: outline.top * unit.y });
      const far = worldToDevicePixel(camera, ratio, { x: outline.right * unit.x, y: outline.bottom * unit.y });
      const width = far.x - x;
      const height = far.y - y;

      // One that is nowhere on the canvas, its name included, is not drawn.
      if (x >= pixels.width || x + Math.max(width, line) <= 0 || y - label >= pixels.height || y + Math.max(height, line) <= 0) {
        continue;
      }

      if (count * 4 === rects.length) {
        const grown = new Float64Array(rects.length * 2);

        grown.set(rects);
        rects = grown;
      }

      rects[count * 4] = x;
      rects[count * 4 + 1] = y;
      rects[count * 4 + 2] = width;
      rects[count * 4 + 3] = height;
      shown[count] = outline;
      count++;
    }

    return count;
  };

  /**
   * @description
   * Draw the rectangle of each TextDraw: its four sides as sharp lines inside its edges.
   * One with no width or no height is a single line.
   *
   * @param count - How many TextDraws the frame shows
   * @param line - How thick the lines are, in device pixels
   */
  const paintRects = (count: number, line: number): void => {
    context.fillStyle = theme.outline;

    for (let index = 0; index < count; index++) {
      const x = rects[index * 4] ?? 0;
      const y = rects[index * 4 + 1] ?? 0;
      const width = Math.max(rects[index * 4 + 2] ?? 0, line);
      const height = Math.max(rects[index * 4 + 3] ?? 0, line);

      context.fillRect(x, y, width, line);
      context.fillRect(x, y + height - line, width, line);
      context.fillRect(x, y, line, height);
      context.fillRect(x + width - line, y, line, height);
    }
  };

  /**
   * @description
   * Draw the two diagonals of each picture, the mark of one in a wireframe: all of them as one path, stroked once
   *
   * @param count - How many TextDraws the frame shows
   * @param line - How thick the lines are, in device pixels
   */
  const paintCrosses = (count: number, line: number): void => {
    let any = false;

    context.beginPath();

    for (let index = 0; index < count; index++) {
      if (shown[index]?.lines !== null) {
        continue;
      }

      const x = rects[index * 4] ?? 0;
      const y = rects[index * 4 + 1] ?? 0;
      const width = rects[index * 4 + 2] ?? 0;
      const height = rects[index * 4 + 3] ?? 0;

      context.moveTo(x, y);
      context.lineTo(x + width, y + height);
      context.moveTo(x + width, y);
      context.lineTo(x, y + height);
      any = true;
    }

    if (any) {
      context.globalAlpha = CROSS_ALPHA;
      context.strokeStyle = theme.outline;
      context.lineWidth = line;
      context.stroke();
      context.globalAlpha = 1;
    }
  };

  /**
   * @description
   * Draw the text of each text TextDraw inside its rectangle, in the interface font: one row for each line the text
   * breaks into, each as tall as its share of the rectangle, on the side the TextDraw is aligned to.
   * The text is the one a script passes, tokens and all. Nothing is drawn once the letters would be specks,
   * and the text is cut at the rectangle only where it would cross it, which few do.
   *
   * Every text is set in the one size the letters were measured at, with the canvas scaled to the size it shows at.
   * A browser lays a text out anew for each size of font it is asked for, and a zoom asks for another with every frame:
   * laid out once, a text costs a zoom little more than it costs a pan.
   *
   * @param count - How many TextDraws the frame shows
   * @param ratio - How many device pixels a CSS pixel takes
   */
  const paintTexts = (count: number, ratio: number): void => {
    let side: TNullable<CanvasTextAlign> = null;

    context.font = textFont;
    context.fillStyle = theme.text;
    context.textBaseline = "middle";

    for (let index = 0; index < count; index++) {
      const outline = shown[index];

      if (outline === undefined || outline.lines === null) {
        continue;
      }

      const x = rects[index * 4] ?? 0;
      const y = rects[index * 4 + 1] ?? 0;
      const width = rects[index * 4 + 2] ?? 0;
      const height = rects[index * 4 + 3] ?? 0;
      const row = height / outline.lines.length;
      const size = row * OUTLINE_TEXT_FILL;

      if (size < OUTLINE_MIN_TEXT * ratio) {
        continue;
      }

      const scale = size / MEASURE_SIZE;
      const margin = size / 4;
      const crosses = outline.lineWidth * size + margin + 1 > width;
      const anchor = outline.align === "left" ? x + margin : outline.align === "center" ? x + width / 2 : x + width - margin;

      // The canvas is told the side only when it changes, which it rarely does from one TextDraw to the next.
      if (outline.align !== side) {
        side = outline.align;
        context.textAlign = side;
      }

      // From here to the next TextDraw the canvas counts from where the text is anchored, in letters of MEASURE_SIZE.
      context.setTransform(scale, 0, 0, scale, anchor, y);

      if (crosses) {
        context.save();
        context.beginPath();
        context.rect((x - anchor) / scale, 0, width / scale, height / scale);
        context.clip();
      }

      for (let line = 0; line < outline.lines.length; line++) {
        context.fillText(outline.lines[line] ?? "", 0, (row * (line + 0.5)) / scale);
      }

      if (crosses) {
        context.restore();
      }
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
  };

  /**
   * @description
   * Draw the name of each TextDraw over the corner of its rectangle, shortened where the rectangle is narrower than it.
   * One too narrow for its name to say anything is not named.
   *
   * @param count - How many TextDraws the frame shows
   * @param ratio - How many device pixels a CSS pixel takes
   */
  const paintNames = (count: number, ratio: number): void => {
    const size = STAGE_SMALL_TEXT * ratio;
    const rise = toDevicePixels(STAGE_LABEL_GAP - 2, ratio);
    const ellipsis = measure(ELLIPSIS, nameFont, nameAdvances);

    context.font = `500 ${size}px ${theme.font}`;
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillStyle = theme.label;

    for (let index = 0; index < count; index++) {
      const outline = shown[index];
      const width = rects[index * 4 + 2] ?? 0;

      if (outline === undefined || width < OUTLINE_MIN_NAME_ROOM * ratio) {
        continue;
      }

      const name = outline.nameWidth * size <= width ? outline.name : shorten(outline, width / size, ellipsis);

      if (name !== "") {
        context.fillText(name, rects[index * 4] ?? 0, (rects[index * 4 + 1] ?? 0) - rise);
      }
    }
  };

  /**
   * @description
   * Paint the whole canvas for a frame, over whatever it showed
   *
   * @param frame - The document, the camera, the target screen and the size of the canvas
   */
  const paint = (frame: IContentFrame): void => {
    const { pixels, ratio, screen } = frame;
    const board = worldToDevicePixelRect(snapCamera(frame.camera, ratio), ratio, getScreenRect(screen));
    const line = getLineWidth(ratio);

    context.globalAlpha = 1;
    context.fillStyle = theme.surround;
    context.fillRect(0, 0, pixels.width, pixels.height);

    // The frame lies around the screen and covers none of its pixels.
    context.fillStyle = theme.frame;
    context.fillRect(board.x - line, board.y - line, board.width + line * 2, board.height + line * 2);
    context.fillStyle = theme.screen;
    context.fillRect(board.x, board.y, board.width, board.height);

    context.font = `500 ${STAGE_LABEL_TEXT * ratio}px ${theme.font}`;
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillStyle = theme.label;
    context.fillText(`${formatScreen(screen)} · ${getScreenShape(screen)}`, board.x, board.y - toDevicePixels(STAGE_LABEL_GAP, ratio));

    const count = place(frame);

    paintRects(count, line);
    paintCrosses(count, line);
    paintTexts(count, ratio);
    paintNames(count, ratio);

    // What the last frame showed beyond this one is let go of.
    shown.length = count;
  };

  return { paint };
}
