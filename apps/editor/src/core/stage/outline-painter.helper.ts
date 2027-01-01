import type { TNullable } from "@eoussama/core";
import type { TLayout } from "@satd/layout";
import type { ITextDraw, TAlignment, TColor } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { TContourKind } from "../enums/contour-kind.enum.ts";
import type { IContourShape, TContourLine } from "../types/contour.type.ts";
import type { IContentFrame } from "../types/frame.type.ts";
import type { IPieceOutline } from "../types/outline.type.ts";
import type { IOutlinePainter } from "../types/painter.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { decodeText } from "@satd/fonts";
import { ELayoutKind } from "@satd/layout";
import { EAlignment, isPreviewFont, isTextFont } from "@satd/model";
import { snapCamera, worldToDevicePixelRect } from "@satd/viewport";
import { getLuminance, readColor, toCssColor } from "../color/color.helper.ts";
import { OUTLINE_MIN_NAME_ROOM, OUTLINE_MIN_TEXT, OUTLINE_TEXT_FILL, STAGE_LABEL_GAP, STAGE_LABEL_TEXT, STAGE_SHADE_ALPHA, STAGE_SHADE_WIDTH, STAGE_SMALL_TEXT } from "../consts/stage.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { getModelName } from "../model/name.helper.ts";
import { formatModel } from "../model/number.helper.ts";
import { isTouching } from "../move/snapping.helper.ts";
import { getLayoutBounds, toPaintedRect, toRect } from "../textdraw/bounds.helper.ts";
import { getTextExtent } from "../textdraw/extent.helper.ts";
import { DISC_REACH } from "../textdraw/joint.helper.ts";
import { labelScreen } from "../view/screen.helper.ts";
import { getScreenRect, getUnitSize } from "../view/units.helper.ts";
import { CONTOUR_MOST, readShape, traceContours, traceLines } from "./contour.helper.ts";
import { createLineMeasure, createLineSplitter, MEASURE_SIZE, OWN_RUNS, placePieces } from "./outline-line.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";
import { createTaken } from "./taken.helper.ts";



/**
 * @description
 * What the painter keeps of a TextDraw from one frame to the next, so that a frame has only to place it.
 * It is kept for as long as the TextDraw has the layout it was made from.
 */
interface IOutline {

  /**
   * @description
   * The layout it was made from
   */
  readonly layout: TNullable<TLayout>;

  /**
   * @description
   * The name of the TextDraw
   */
  readonly name: string;

  /**
   * @description
   * The rectangle the TextDraw takes on the screen, in world units, which its name stands over the corner of
   */
  readonly bounds: IRect;

  /**
   * @description
   * What is drawn as a whole rectangle, in world units: the box of a text, the rectangle of a sprite or of a model preview,
   * or the place of a TextDraw the game draws nothing of. It is null for a text with no box.
   */
  readonly frame: TNullable<IRect>;

  /**
   * @description
   * Whether it is a picture, a sprite or a model preview the game draws as one, whose rectangle is crossed by its diagonals
   */
  readonly isPicture: boolean;

  /**
   * @description
   * What a picture is of, written in its middle: the texture of a sprite or the model of a preview. It is empty for a text.
   */
  readonly caption: string;

  /**
   * @description
   * How wide the caption is in the interface font, as a multiple of the size it is set at
   */
  readonly captionWidth: number;

  /**
   * @description
   * What is written in the middle of a picture that is too narrow for its caption: the number of the model of a preview,
   * without its name. It is the caption itself for anything else.
   */
  readonly shortCaption: string;

  /**
   * @description
   * How wide the short caption is in the interface font, as a multiple of the size it is set at
   */
  readonly shortCaptionWidth: number;

  /**
   * @description
   * The rectangle around the glyphs and the buttons of each line of a text that the game draws something of, in world units, from the top one down
   */
  readonly lines: ReadonlyArray<IRect>;

  /**
   * @description
   * What those lines say, in one stretch for each, or in those its buttons part it in
   */
  readonly pieces: ReadonlyArray<IInkedPiece>;

  /**
   * @description
   * The side of its rectangle a line is set on, as a canvas names it: the side the text is aligned to
   */
  readonly align: CanvasTextAlign;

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

  /**
   * @description
   * Which of the shapes it is that are drawn as one line around all that go together, or null for anything else and for one that is in no group
   */
  readonly shape: TNullable<TContourKind>;

  /**
   * @description
   * The group it is right in, or null for none
   */
  readonly group: TNullable<string>;

  /**
   * @description
   * Its color, which tells what goes together
   */
  readonly color: number;

  /**
   * @description
   * How large its picture is in canvas units, as one text, which those that are as large have in common
   */
  readonly size: string;

  /**
   * @description
   * Whether it is a part of the group it is in, as in a copy of a prefab and in what is ready-made
   */
  readonly isPart: boolean;

  /**
   * @description
   * What the model of a preview was called when the caption was written, which can be known only after the document is.
   * It is empty for anything else.
   */
  readonly title: string;
}

/**
 * @description
 * A stretch of a line with what it takes to write it in the colors its tokens give it
 */
interface IInkedPiece extends IPieceOutline {

  /**
   * @description
   * What it says color by color, or null for a stretch no token colors, which is written whole
   */
  readonly inks: TNullable<ReadonlyArray<IInkedWords>>;
}

/**
 * @description
 * Letters of a stretch that have one color
 */
interface IInkedWords {

  /**
   * @description
   * What they say
   */
  readonly text: string;

  /**
   * @description
   * How far the letters before them reach at the size they are measured at, in pixels
   */
  readonly offset: number;

  /**
   * @description
   * The color a token gave them, or null for the color of the TextDraw
   */
  readonly ink: TNullable<IInk>;
}

/**
 * @description
 * A color a token of a text gives, as it is drawn with
 */
interface IInk {

  /**
   * @description
   * The color, as CSS
   */
  readonly style: string;

  /**
   * @description
   * How light it is, from 0 to 1
   */
  readonly luminance: number;
}

/**
 * @description
 * What of a group is drawn as one, with the lines around it
 */
interface IJoined {

  /**
   * @description
   * Which of the TextDraws that show it is made of, by their places among them
   */
  readonly members: ReadonlyArray<number>;

  /**
   * @description
   * The lines, in device pixels
   */
  readonly lines: ReadonlyArray<TContourLine>;
}

/**
 * @description
 * The colors a TextDraw is drawn in outline with
 */
interface IOutlineColors {

  /**
   * @description
   * The color of the lines
   */
  readonly outline: string;

  /**
   * @description
   * The color of its name, and of what a picture is of
   */
  readonly name: string;

  /**
   * @description
   * The color of what a text says
   */
  readonly text: string;

  /**
   * @description
   * Whether what they lie on is light
   */
  readonly isOnLight: boolean;
}

/**
 * @description
 * How light a color is at the least, from 0 to 1, that is read on black: one that is darker, as black itself and the blue of the game are, stands out from it by less than 3 to 1
 */
const READ_ON_BLACK = 0.1;

/**
 * @description
 * How light a color is from which on black stands out more from it than white
 */
const MIDDLE_LUMINANCE = 0.179;

/**
 * @description
 * How thick a light edge is beside a dark one: it is what dark letters are seen by, and would make them look bold otherwise
 */
const LIGHT_EDGE = 2 / 3;

/**
 * @description
 * What ends a name that is too long for the room it has
 */
const ELLIPSIS = "…";

/**
 * @description
 * How opaque the quieter lines of a wireframe are: the diagonals of a picture, and the rectangle around a line of text
 */
const QUIET_ALPHA = 0.5;

/**
 * @description
 * How much room a caption leaves free on each side of it in its picture, in CSS pixels
 */
const CAPTION_MARGIN = 4;

/**
 * @description
 * How large the squares are by which it is told whether words lie on one another, in CSS pixels
 */
const TAKEN_CELL = 4;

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
 * Take a TextDraw that is a plain rectangle or a disc for what goes into the lines around its group
 *
 * @param outline - What is kept of it
 * @param rect - Where it is, in whole device pixels
 * @returns The shape, or null for anything else
 */
function toShape(outline: Pick<IOutline, "color" | "shape" | "size">, rect: IRect | undefined): TNullable<IContourShape> {
  const { color, shape, size } = outline;

  return shape === null || rect === undefined ? null : { kind: shape, rect, color, size };
}

/**
 * @description
 * Create the painter of the outlines: what draws TextDraws without the game's fonts or textures, as labeled wireframes.
 * It is the whole of the outline view, and in the game view it draws the TextDraws the game's own pixels are not there for.
 *
 * Everything it draws of a TextDraw is where the layout puts it:
 *
 * - The box of a text, as a rectangle.
 * - Each line of a text the game draws something of, as a quiet rectangle around its glyphs with what the line says
 *   set inside it in the interface font, as wide as the game makes the line: its letters are stretched or squeezed to that.
 *   Of a line that goes past an edge of the screen it is what the game draws of it: each letter that starts on the screen, and no other.
 *   Tokens are left out, as they take no room, and the place of a button is left free. What one colors has that very color, and the rest the quiet one
 *   every text has here, whatever its own is. A color that is hard to see on what it lies on has an edge that is not: a light one around black, a dark one around white.
 * - A sprite or a model preview, as its rectangle with its two diagonals and, where there is room, what it is a picture of.
 * - The plain rectangles and the discs of a group, as one line around those that have one color, with nothing written in it or over it:
 *   a window that is made of nine of them looks like a window then (core/stage/contour.helper.ts).
 * - A TextDraw the game draws nothing of, as a dot where it is.
 * - Its name, over the corner of the rectangle it takes. One that would lie on the words of another TextDraw, or on another name,
 *   is left out: neither could be read.
 *
 * What lies over the game's screen has the colors that are seen on it, whatever the look of the editor is. What lies beyond its edge lies on
 * what surrounds the screen, and has the colors of the look: a TextDraw that crosses the edge has the ones on one side and the others on the other.
 *
 * A frame is painted in a time that does not grow with what it took to work out. What is kept of a TextDraw is worked out
 * once for each layout it has. One that is nowhere on the canvas is skipped, and so is one that is hidden in the editor.
 * What is on it is painted kind by kind, each in the order of the document, so that the canvas is told its color and its font
 * once for all of a kind. What a player points at can be drawn in a color of its own, as the game colors it: its letters or its picture, and neither its box
 * nor what a token of the text gives another color.
 * The letters of a name are measured once each, and what a line says as a whole, and the painter keeps both:
 * one made before the interface font arrived has measured another font, and is to be made anew.
 *
 * @param theme - The theme of the stage
 * @returns The painter
 */
export function createOutlinePainter(theme: IStageTheme): IOutlinePainter {
  const outlines = new WeakMap<ITextDraw, IOutline>();
  const splitLine = createLineSplitter();
  const inks = new Map<TColor, IInk>();
  // What stretches say color by color, by the colors they have, which are the same ones for as long as a line says the same.
  const inked = new WeakMap<IPieceOutline["runs"], { readonly text: string; readonly inks: ReadonlyArray<IInkedWords> }>();
  const isLightAround = getLuminance(readColor(theme.surround)[1] ?? 0) > MIDDLE_LUMINANCE;
  const textAdvances = new Map<string, number>();
  const nameAdvances = new Map<string, number>();
  const measureLine = createLineMeasure(theme.font);
  const textFont = `${MEASURE_SIZE}px ${theme.font}`;
  const nameFont = `500 ${MEASURE_SIZE}px ${theme.font}`;

  // The TextDraws a frame shows, where the rectangle each takes is, in device pixels, and whether any of it, its name included,
  // lies beyond the edge of the game's screen. All are written over by every frame.
  const shown: Array<IOutline> = [];
  const places: Array<IRect> = [];
  const beyond: Array<boolean> = [];
  // Which of them are drawn as one with others of their group.
  const isJoined: Array<boolean> = [];
  // What of the plain rectangles and discs of the groups is nowhere on the canvas, which those on it are told by as well: a few dots are a ring by all of it.
  const unseen: Array<readonly [group: string, shape: IContourShape]> = [];

  // Where the words of the frame are.
  const taken = createTaken();

  /**
   * @description
   * Measure how wide a string is in the interface font, as a multiple of the size it is set at.
   * Each letter is measured once and its width kept, and a string is as wide as its letters together:
   * what the font draws closer or further apart than that is less than a letter.
   *
   * @param context - The context to measure on
   * @param text - The string to measure
   * @param font - The font to measure a letter in, at MEASURE_SIZE
   * @param advances - The widths of the letters already measured in that font
   * @returns The width of the string, where 1 is the size of the font
   */
  const measure = (context: CanvasRenderingContext2D, text: string, font: string, advances: Map<string, number>): number => {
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
   * Read a color of a token as it is drawn with. There are a few dozen of them at the most, with all that are lighter.
   *
   * @param color - The color
   * @returns The color, as CSS, and how light it is
   */
  const readInk = (color: TColor): IInk => {
    const ink = inks.get(color) ?? { style: toCssColor(color), luminance: getLuminance(color) };

    inks.set(color, ink);

    return ink;
  };

  /**
   * @description
   * Part what a stretch says by the colors its tokens give it. The letters of each start where those before them end.
   *
   * @param piece - The stretch
   * @param measureWords - Measures how wide some words are
   * @returns The same with its colors
   */
  const toInked = (piece: IPieceOutline, measureWords: (text: string) => number): IInkedPiece => {
    const { runs, text } = piece;
    const known = inked.get(runs);

    if (runs === OWN_RUNS) {
      return { ...piece, inks: null };
    }

    if (known?.text === text) {
      return { ...piece, inks: known.inks };
    }

    const inks = runs.map(({ color, start }, index) => ({
      text: text.slice(start, runs[index + 1]?.start).trimEnd(),
      offset: start === 0 ? 0 : measureWords(text.slice(0, start)) * MEASURE_SIZE,
      ink: color === null ? null : readInk(color),
    })).filter(words => words.text !== "");

    inked.set(runs, { text, inks });

    return { ...piece, inks };
  };

  /**
   * @description
   * Tell the lines of a text the game draws something of: for each, the rectangle around what it draws for the line itself,
   * leaving its shadow and its outline out, and what the line says
   *
   * @param context - The context to measure on
   * @param layout - The layout of the TextDraw
   * @returns The rectangle of each line, and what the lines say, both from the top one down
   */
  const readLines = (context: CanvasRenderingContext2D, layout: TNullable<TLayout>): Pick<IOutline, "lines" | "pieces"> => {
    const lines: Array<IRect> = [];
    const pieces: Array<IInkedPiece> = [];
    const measureWords = (text: string): number => measureLine(context, text);

    if (layout?.kind !== ELayoutKind.TEXT) {
      return { lines, pieces };
    }

    let started: TNullable<TColor> = null;
    let ended: TNullable<TColor> = null;

    for (const [index, rect] of getTextExtent(layout).lines.entries()) {
      const { bytes = [], color = 0 } = layout.lines[index] ?? {};

      // A line goes on in the color the one before it ends in, or starts in that one's once more, which is up to the font buffer of the game.
      started = ended === null || ended >>> 8 === color >>> 8 ? ended : started;

      const [parts, after] = splitLine(decodeText(bytes), started);

      ended = after;

      // Letters with no width show nothing beside the box they come with.
      if (rect !== null && (rect.width > 0 || layout.box === null)) {
        lines.push(rect);
        pieces.push(...placePieces(layout, index, parts, rect, measureWords).filter(piece => piece !== null).map(piece => toInked(piece, measureWords)));
      }
    }

    return { lines, pieces };
  };

  /**
   * @description
   * Read what the painter keeps of a TextDraw, working it out the first time the TextDraw is seen with the layout it has
   *
   * @param context - The context to measure on
   * @param textdraw - The TextDraw
   * @param frame - The frame being painted, whose layout says where the TextDraw is
   * @returns What to draw of it, in world units
   */
  const read = (context: CanvasRenderingContext2D, textdraw: ITextDraw, frame: IContentFrame): IOutline => {
    const layout = frame.layout.layouts.get(textdraw.id) ?? null;
    const kept = outlines.get(textdraw);
    const title = isPreviewFont(textdraw.font) ? formatModel(textdraw.preview.model, getModelName(textdraw.preview.model)) : "";

    if (kept !== undefined && kept.layout === layout && kept.title === title) {
      return kept;
    }

    const bounds = getLayoutBounds(textdraw, layout, frame.layout.screen);
    const isPicture = layout !== null && layout.kind !== ELayoutKind.TEXT;
    const { lines, pieces } = readLines(context, layout);
    const box = layout?.kind === ELayoutKind.TEXT && layout.box !== null ? toRect(layout.box.rectangle) : null;
    const caption = !isPicture || isTextFont(textdraw.font) ? "" : isPreviewFont(textdraw.font) ? title : textdraw.text;
    const shortCaption = isPicture && isPreviewFont(textdraw.font) ? formatModel(textdraw.preview.model, null) : caption;
    const outline: IOutline = {
      layout,
      name: textdraw.name,
      bounds,
      // A picture is its rectangle, and a TextDraw with nothing else to show is the place it has.
      frame: isPicture || (box === null && lines.length === 0) ? bounds : box,
      isPicture,
      caption,
      captionWidth: measure(context, caption, textFont, textAdvances),
      shortCaption,
      shortCaptionWidth: measure(context, shortCaption, textFont, textAdvances),
      lines,
      pieces,
      align: ALIGNS[textdraw.alignment],
      nameWidth: measure(context, textdraw.name, nameFont, nameAdvances),
      shortenedFor: -1,
      shortened: "",
      shape: isPicture && textdraw.group !== null ? readShape(textdraw) : null,
      group: textdraw.group,
      color: textdraw.color,
      size: `${textdraw.textSize.x.toFixed(2)} ${textdraw.textSize.y.toFixed(2)}`,
      isPart: textdraw.part !== undefined,
      title,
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
   * Draw the four sides of a rectangle as sharp lines inside its edges, all at once: a screen full of TextDraws has thousands of them.
   * One with no width or no height is a single line, which is filled, since a stroke would end short of it.
   *
   * @param context - The context to draw on, which fills and strokes in the color of the lines, and strokes as thick as they are
   * @param rect - The rectangle, in whole device pixels
   * @param line - How thick the lines are, in device pixels
   */
  const strokeRect = (context: CanvasRenderingContext2D, rect: IRect, line: number): void => {
    const { height, width, x, y } = rect;

    if (width <= line || height <= line) {
      context.fillRect(x, y, Math.max(width, line), Math.max(height, line));
    }
    else {
      context.strokeRect(x + line / 2, y + line / 2, width - line, height - line);
    }
  };

  /**
   * @description
   * Write a few words, with a dark edge around their letters where what lies behind them may be light
   *
   * @param context - The context to write on, which is told how thick the edge is
   * @param text - The words
   * @param x - Where they are set across the canvas, by the side the context is told
   * @param y - Where they are set down the canvas
   * @param isShaded - Whether they are given the edge
   */
  const write = (context: CanvasRenderingContext2D, text: string, x: number, y: number, isShaded: boolean): void => {
    if (isShaded) {
      context.strokeText(text, x, y);
    }

    context.fillText(text, x, y);
  };

  /**
   * @description
   * Tell which edge letters have for what they lie on. Where that is known to be dark or light only those have one that are hard to see on it,
   * and where it can be anything, as a picture is, all of them have the one they stand out from the most: a dark one around what is light, and a light one around the rest.
   *
   * @param ink - The color of the letters, or null for that of the TextDraw, which is light on the screen and right for the look beyond it
   * @param colors - The colors of where they are
   * @param isShaded - Whether what lies behind may be anything
   * @returns The color of the edge, or null for none
   */
  const getEdge = (ink: TNullable<IInk>, colors: IOutlineColors, isShaded: boolean): TNullable<string> => {
    const luminance = ink?.luminance ?? 1;

    if (isShaded) {
      return luminance > MIDDLE_LUMINANCE ? theme.shade : theme.text;
    }

    if (colors.isOnLight) {
      return ink !== null && luminance > MIDDLE_LUMINANCE ? theme.shade : null;
    }

    return luminance < READ_ON_BLACK ? theme.outline : null;
  };

  /**
   * @description
   * Draw nowhere but in some rectangles, one within the other: in the first, and in none of what the second takes of it.
   * It lasts until the context is restored.
   *
   * @param context - The context to draw on
   * @param rects - The rectangles, in whole device pixels
   */
  const clip = (context: CanvasRenderingContext2D, rects: ReadonlyArray<IRect>): void => {
    context.save();
    context.beginPath();
    rects.forEach(({ x, y, width, height }) => context.rect(x, y, width, height));
    context.clip("evenodd");
  };

  /**
   * @description
   * Add the two diagonals of a rectangle to the path of a context
   *
   * @param context - The context to draw on
   * @param rect - The rectangle, in whole device pixels
   */
  const crossRect = (context: CanvasRenderingContext2D, rect: IRect): void => {
    const { x, y, width, height } = rect;

    context.moveTo(x, y);
    context.lineTo(x + width, y + height);
    context.moveTo(x + width, y);
    context.lineTo(x, y + height);
  };

  /**
   * @description
   * Draw the shade under every line of the TextDraws that show: the same lines, thicker and dark, which stand out
   * from a light background as the lines themselves stand out from a dark one. They are one path, drawn at once,
   * so that it is no darker where two of them cross.
   *
   * @param context - The context to draw on
   * @param locate - Tells where a rectangle of the world lies on the canvas, in whole device pixels
   * @param line - How thick the lines are, in device pixels
   * @param joined - What is drawn as one, with the lines around it
   * @param isDrawn - Tells whether a TextDraw is drawn, by its place among those that show
   */
  const shade = (context: CanvasRenderingContext2D, locate: (rect: IRect) => IRect, line: number, joined: ReadonlyArray<IJoined>, isDrawn: (index: number) => boolean): void => {
    const add = (rect: IRect): void => {
      context.rect(rect.x + line / 2, rect.y + line / 2, Math.max(rect.width - line, 0), Math.max(rect.height - line, 0));
    };

    context.globalAlpha = STAGE_SHADE_ALPHA;
    context.strokeStyle = theme.shade;
    context.lineWidth = line * 3;
    context.lineJoin = "round";
    context.beginPath();

    for (const [index, outline] of shown.entries()) {
      if (!isDrawn(index)) {
        continue;
      }

      if (outline.frame !== null && !isJoined[index]) {
        const rect = locate(outline.frame);

        add(rect);

        if (outline.isPicture) {
          crossRect(context, rect);
        }
      }

      for (const rect of outline.lines) {
        add(locate(rect));
      }
    }

    joined.filter(({ members }) => members.some(isDrawn)).forEach(({ lines }) => traceLines(context, lines, line));
    context.stroke();
  };

  /**
   * @description
   * Find what of the groups that show is drawn as one
   *
   * @param reach - How far off the edge of a rectangle a disc can be that goes with it, in device pixels
   * @param pixel - How large the pixels are that edges are at, in device pixels
   * @returns What of each group is, with the lines around it
   */
  const join = (reach: Readonly<Record<"x" | "y", number>>, pixel: number): ReadonlyArray<IJoined> => {
    const groups = new Map<string, { readonly members: Array<number>; readonly shapes: Array<IContourShape> }>();

    isJoined.length = shown.length;
    isJoined.fill(false);

    for (const [index, outline] of shown.entries()) {
      const shape = toShape(outline, places[index]);

      if (outline.group !== null && shape !== null) {
        const known = groups.get(outline.group) ?? { members: [], shapes: [] };

        known.members.push(index);
        known.shapes.push(shape);
        groups.set(outline.group, known);
      }
    }

    unseen.forEach(([group, shape]) => groups.get(group)?.shapes.push(shape));

    return [...groups.values()].filter(({ shapes }) => shapes.length <= CONTOUR_MOST).map(({ members, shapes }) => {
      members.forEach((index) => {
        isJoined[index] = true;
      });

      return { members, lines: traceContours(shapes, reach, pixel) };
    });
  };

  return {
    paint(context: CanvasRenderingContext2D, frame: IContentFrame, isOutlined: (id: string) => boolean = () => true, tint?: string): void {
      const { pixels, ratio } = frame;
      const camera = snapCamera(frame.camera, ratio);
      const board = worldToDevicePixelRect(camera, ratio, getScreenRect(frame.screen));
      const line = getLineWidth(ratio);
      const label = toDevicePixels(STAGE_SMALL_TEXT + STAGE_LABEL_GAP, ratio);
      let count = 0;

      unseen.length = 0;

      /**
       * @description
       * Tell where a rectangle of the world lies on the canvas. Over what the game view painted it is
       * where the pixels the game would fill for it lie, as it is for the frames of what is selected.
       *
       * @param rect - The rectangle, in world units
       * @returns The rectangle, in whole device pixels
       */
      const locate = (rect: IRect): IRect => worldToDevicePixelRect(camera, ratio, frame.mode === EViewMode.GAME ? toPaintedRect(rect) : rect);

      for (const textdraw of frame.document.textdraws) {
        // One that is hidden in the editor is not drawn, though the game would draw it.
        if (frame.hidden.has(textdraw.id) || !isOutlined(textdraw.id)) {
          continue;
        }

        const outline = read(context, textdraw, frame);
        const place = locate(outline.bounds);

        // One that is nowhere on the canvas, its name included, is not drawn.
        if (place.x < pixels.width && place.x + Math.max(place.width, line) > 0 && place.y - label < pixels.height && place.y + Math.max(place.height, line) > 0) {
          shown[count] = outline;
          places[count] = place;
          beyond[count] = place.x < board.x || place.y - label < board.y || place.x + place.width > board.x + board.width || place.y + place.height > board.y + board.height;
          count++;

          continue;
        }

        const shape = toShape(outline, place);

        if (outline.group !== null && shape !== null) {
          unseen.push([outline.group, shape]);
        }
      }

      // What the last frame showed beyond this one is let go of.
      shown.length = count;
      places.length = count;
      beyond.length = count;

      if (count === 0) {
        return;
      }

      const unit = getUnitSize(frame.screen);
      const scale = camera.zoom * ratio;
      const joined = join({ x: Math.max(1, unit.x * scale * DISC_REACH), y: Math.max(1, unit.y * scale * DISC_REACH) }, frame.mode === EViewMode.GAME ? Math.max(1, scale) : 1);
      const joinedGroups = new Set(joined.map(({ members: [first = 0] }) => shown[first]?.group));

      /**
       * @description
       * Draw what the frame shows of the TextDraws in some colors. Which words are left out is worked out with all of them,
       * so that it comes out the same whichever are drawn.
       *
       * @param colors - The colors
       * @param isShaded - Whether what lies behind may be as light as they are, and is to be shaded
       * @param isDrawn - Tells whether a TextDraw is drawn, by its place among those the frame shows
       */
      const draw = (colors: IOutlineColors, isShaded: boolean, isDrawn: (index: number) => boolean = () => true): void => {
        if (isShaded) {
          shade(context, locate, line, joined, isDrawn);
        }

        const lines = isShaded ? colors.text : colors.outline;

        const drawIn = (style: string): void => {
          context.fillStyle = style;
          context.strokeStyle = style;
        };

        context.globalAlpha = 1;
        context.lineWidth = line;
        context.lineJoin = "miter";
        drawIn(lines);

        for (const [index, outline] of shown.entries()) {
          if (outline.frame !== null && isDrawn(index) && !isJoined[index]) {
            if (tint !== undefined) {
              drawIn(outline.isPicture ? tint : lines);
            }

            strokeRect(context, locate(outline.frame), line);
          }
        }

        if (joined.length > 0) {
          context.strokeStyle = tint ?? lines;
          // What is round in it meets what is not at any angle.
          context.lineJoin = "round";
          context.beginPath();
          joined.filter(({ members }) => members.some(isDrawn)).forEach(contour => traceLines(context, contour.lines, line));
          context.stroke();
        }

        // The rectangle around a line of text is quieter than a box, and so are the diagonals of a picture.
        context.globalAlpha = QUIET_ALPHA;
        context.lineJoin = "miter";
        drawIn(lines);
        context.beginPath();

        for (const [index, outline] of shown.entries()) {
          if (!isDrawn(index)) {
            continue;
          }

          for (const rect of outline.lines) {
            strokeRect(context, locate(rect), line);
          }

          if (outline.isPicture && outline.frame !== null && !isJoined[index]) {
            crossRect(context, locate(outline.frame));
          }
        }

        context.strokeStyle = tint ?? lines;
        context.stroke();
        // A browser takes the path it has along with each change of the scale, and every line of text below is one: that of a thousand pictures would cost more than the letters.
        context.beginPath();
        context.globalAlpha = 1;

        // Every line is set in the one size the letters were measured at, with the canvas scaled to the size it shows at:
        // a browser lays a text out anew for each size of font it is asked for, and a zoom asks for another with every frame.
        let side: TNullable<CanvasTextAlign> = null;
        // What a token colors keeps its color in the game while the rest is pointed at.
        const own = tint ?? colors.text;
        let filled = own;

        const fill = (style: string): void => {
          if (style !== filled) {
            filled = style;
            context.fillStyle = style;
          }
        };

        taken.clear(pixels, TAKEN_CELL * ratio);
        context.strokeStyle = theme.shade;
        context.lineJoin = "round";
        context.font = textFont;
        context.fillStyle = own;
        context.textBaseline = "middle";

        for (const [index, outline] of shown.entries()) {
          for (const text of outline.pieces) {
            const { x, y, width, height } = locate(text.rect);
            const size = height * OUTLINE_TEXT_FILL;

            // Nothing is drawn once the letters would be specks.
            if (size < OUTLINE_MIN_TEXT * ratio || text.width === 0 || width <= 0) {
              continue;
            }

            taken.take({ x, y, width, height });

            if (!isDrawn(index)) {
              continue;
            }

            const align = text.inks === null ? outline.align : "left";

            // The canvas is told the side only when it changes, which it rarely does from one line to the next.
            if (align !== side) {
              side = align;
              context.textAlign = side;
            }

            // A line is as wide as the game makes it, whatever it is in the interface font: it is squeezed or stretched into its rectangle.
            const scale = size / MEASURE_SIZE;
            const squeeze = width / (text.width * size);
            const anchor = side === "left" ? x : side === "center" ? x + width / 2 : x + width;

            context.setTransform(scale * squeeze, 0, 0, scale, anchor, y + height / 2);
            // The edge is drawn with the canvas scaled as well: it is kept to its width across letters that are stretched, and is a little thinner over them.
            const thickness = STAGE_SHADE_WIDTH * ratio / (scale * Math.max(1, Math.sqrt(squeeze)));

            if (text.inks === null) {
              if (isShaded) {
                context.lineWidth = thickness;
              }

              fill(own);
              write(context, text.text, 0, 0, isShaded);

              continue;
            }

            // The edges come before all of the letters, so that none lies over the letter beside it.
            for (const { ink, offset, text: words } of text.inks) {
              const edge = getEdge(ink, colors, isShaded);

              if (edge !== null) {
                context.lineWidth = edge === theme.shade ? thickness : thickness * LIGHT_EDGE;
                context.strokeStyle = edge;
                context.strokeText(words, offset, 0);
                context.strokeStyle = theme.shade;
              }
            }

            for (const { ink, offset, text: words } of text.inks) {
              fill(ink?.style ?? own);
              context.fillText(words, offset, 0);
            }
          }
        }

        context.setTransform(1, 0, 0, 1, 0, 0);

        const small = STAGE_SMALL_TEXT * ratio;
        const margin = toDevicePixels(CAPTION_MARGIN, ratio);

        // With an edge around them the letters are as light as the lines of the texts are: a quieter color is lost in the edge.
        context.lineWidth = STAGE_SHADE_WIDTH * ratio;
        context.font = `${small}px ${theme.font}`;
        context.fillStyle = tint ?? (isShaded ? colors.text : colors.name);
        context.textAlign = "center";

        for (const [index, outline] of shown.entries()) {
          const place = places[index];

          // A picture says what it is of where it has the room to, and as much of it as it has the room for.
          if (place === undefined || outline.caption === "" || isJoined[index] || small + margin * 2 > place.height) {
            continue;
          }

          const room = (place.width - margin * 2) / small;
          const caption = outline.captionWidth <= room ? outline.caption : outline.shortCaptionWidth <= room ? outline.shortCaption : "";

          if (caption !== "") {
            const width = (caption === outline.caption ? outline.captionWidth : outline.shortCaptionWidth) * small;

            taken.take({ x: place.x + (place.width - width) / 2, y: place.y + (place.height - small) / 2, width, height: small });

            if (isDrawn(index)) {
              write(context, caption, place.x + place.width / 2, place.y + place.height / 2, isShaded);
            }
          }
        }

        const rise = toDevicePixels(STAGE_LABEL_GAP - 2, ratio);
        const ellipsis = measure(context, ELLIPSIS, nameFont, nameAdvances);
        const size = STAGE_LABEL_TEXT * ratio;

        // The screen has its own label over its corner, where the name of what lies in that corner would go.
        taken.take({ x: board.x, y: board.y - toDevicePixels(STAGE_LABEL_GAP, ratio) - size, width: measure(context, labelScreen(frame.screen), nameFont, nameAdvances) * size, height: size });

        context.font = `500 ${small}px ${theme.font}`;
        context.fillStyle = isShaded ? colors.text : colors.name;
        context.textAlign = "left";
        context.textBaseline = "alphabetic";

        for (const [index, outline] of shown.entries()) {
          const place = places[index];

          // One too narrow for its name to say anything is not named, nor is a part of what is drawn as one.
          if (place === undefined || place.width < OUTLINE_MIN_NAME_ROOM * ratio || isJoined[index] || (outline.isPart && joinedGroups.has(outline.group))) {
            continue;
          }

          const name = outline.nameWidth * small <= place.width ? outline.name : shorten(outline, place.width / small, ellipsis);
          const room = { x: place.x, y: place.y - rise - small, width: Math.min(outline.nameWidth * small, place.width), height: small };

          if (name !== "" && !taken.isTaken(room)) {
            taken.take(room);

            if (isDrawn(index)) {
              write(context, name, place.x, place.y - rise, isShaded);
            }
          }
        }
      };

      // Black alone is sure to be dark. Anything else, and what the game view painted, may be as light as the lines are.
      const isShaded = frame.mode === EViewMode.GAME || frame.background.kind !== EBackground.BLACK;
      const inner = { outline: theme.outline, name: theme.name, text: theme.text, isOnLight: false };
      const outer = { outline: theme.outerOutline, name: theme.outerOutline, text: theme.outerText, isOnLight: isLightAround };

      // The HUD over black is light in a few places. Only what lies over one of its parts is shaded for it, its name included,
      // so that a screen full of TextDraws is drawn as fast with the HUD as without.
      const parts = isShaded ? [] : frame.hud.filter(image => !image.isOver).map(image => worldToDevicePixelRect(camera, ratio, image.rect));
      const lit = parts.length === 0 ? [] : places.map(({ x, y, width, height }) => parts.some(part => isTouching(part, { x, y: y - label, width, height: height + label })));

      const drawInner = (): void => {
        if (lit.includes(true)) {
          draw(inner, false, index => lit[index] !== true);
          draw(inner, true, index => lit[index] === true);
        }
        else {
          draw(inner, isShaded);
        }
      };

      // Nothing tells the two sides of the edge apart where nothing lies beyond it, or where what surrounds the screen is as dark as it is.
      if (!beyond.includes(true) || (inner.outline === outer.outline && inner.text === outer.text)) {
        drawInner();

        return;
      }

      // What crosses the edge of the screen is drawn on both sides of it, each time with the colors that are seen there.
      clip(context, [board]);
      drawInner();
      context.restore();
      clip(context, [{ x: 0, y: 0, ...pixels }, board]);
      draw(outer, false, index => beyond[index] === true);
      context.restore();
    },
  };
}
