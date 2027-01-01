import type { ICamera } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";
import type { IShownText, ITyped, IWritten, TTextRange } from "../types/typing.type.ts";

import { ETokenKind } from "@satd/layout";
import { worldToDevicePixel } from "@satd/viewport";
import { READOUT_TEXT } from "../consts/stage.const.ts";
import { readWritten } from "../typing/beside.helper.ts";
import { traceTyped } from "../typing/caret.helper.ts";
import { standAt } from "../typing/place.helper.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { grow } from "./frame-painter.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/*
 * What is drawn over a text while it is typed right on the canvas. The letters are none of it: they are the document's, painted as ever.
 */

/**
 * @description
 * What everything here is drawn with
 */
interface ITypingView {

  /**
   * @description
   * The context to draw on
   */
  readonly context: CanvasRenderingContext2D;

  /**
   * @description
   * The frame being drawn
   */
  readonly frame: IFrame;

  /**
   * @description
   * The theme of the stage
   */
  readonly theme: IStageTheme;

  /**
   * @description
   * What is typed
   */
  readonly typed: ITyped;

  /**
   * @description
   * Where a caret stands in it
   */
  readonly shown: IShownText;

  /**
   * @description
   * Tell where a place across is on the canvas
   *
   * @param x - The place, in world units
   * @returns The place, in whole device pixels
   */
  readonly toX: (x: number) => number;

  /**
   * @description
   * Tell where a line is on the canvas, from its top to that of the next one
   *
   * @param index - The number of the line
   * @returns Its top and its bottom, in whole device pixels
   */
  readonly toSpan: (index: number) => readonly [top: number, bottom: number];
}

/**
 * @description
 * How opaque what lies over the letters that are selected is
 */
const SELECTION_ALPHA = 0.4;

/**
 * @description
 * How thick the caret is, in CSS pixels
 */
const CARET_WIDTH = 1.5;

/**
 * @description
 * How far what is selected goes past the end of a line whose new line is selected too, in CSS pixels
 */
const BREAK_WIDTH = 5;

/**
 * @description
 * How high the mark of a code is, and half as wide, in CSS pixels
 */
const MARK_SIZE = 3;

/**
 * @description
 * How far the words of a label stand from its edge, across and down, in CSS pixels
 */
const LABEL_PADDING = { x: 4, y: 2 };

/**
 * @description
 * How far a label stands from its line, over it and under it, in CSS pixels
 */
const LABEL_GAP = { over: 2, under: 4 };

/**
 * @description
 * What codes are written in: the letters code has everywhere in the editor
 */
const CODE_FONT = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace";

/**
 * @description
 * List where a part of the text is on the canvas, line by line
 *
 * @param view - What is drawn with
 * @param range - The part of the text
 * @returns For each line it is on: its number, and where the part starts and ends across, in device pixels
 */
function listStretches(view: ITypingView, range: TTextRange): Array<readonly [line: number, start: number, end: number]> {
  const { frame, shown, toX } = view;
  const [start, end] = range;

  return shown.lines.flatMap((line, index) => {
    if (end < line.start || start > line.end || (end === line.start && index > 0)) {
      return [];
    }

    const isBroken = index < shown.lines.length - 1 && !line.isWrapped && end > line.end;
    const from = toX(line.toX(Math.max(start, line.start)));
    const to = toX(line.toX(Math.min(end, line.end))) + (isBroken ? toDevicePixels(BREAK_WIDTH, frame.ratio) : 0);

    return [[index, Math.min(from, to), Math.max(from, to)] as const];
  });
}

/**
 * @description
 * Draw one frame around all the words that were given a color just now, whatever lines they are on. A tint over them would change the color,
 * and a line between two of theirs would go through the letters that hang down there.
 *
 * @param view - What is drawn with
 */
function paintColored(view: ITypingView): void {
  const { context, frame, theme, toSpan, typed } = view;
  const line = getLineWidth(frame.ratio);

  const rects = listStretches(view, [typed.start, typed.end]).map(([index, start, end]) => {
    const [top, bottom] = toSpan(index);

    return { x: start, y: top, width: end - start, height: bottom - top };
  });

  context.save();

  // Everything but the words is drawn on, which leaves the edge of them all.
  for (const { height, width, x, y } of rects) {
    context.beginPath();
    context.rect(0, 0, frame.pixels.width, frame.pixels.height);
    context.rect(x, y, width, height);
    context.clip("evenodd");
  }

  for (const [color, by] of [[theme.casing, line * 2], [theme.select, line]] as const) {
    context.fillStyle = color;
    rects.map(rect => grow(rect, by)).forEach(({ height, width, x, y }) => context.fillRect(x, y, width, height));
  }

  context.restore();
}

/**
 * @description
 * Draw what is selected: a tint over the letters, as high as the lines are apart
 *
 * @param view - What is drawn with
 */
function paintSelection(view: ITypingView): void {
  const { context, theme, toSpan, typed } = view;

  context.fillStyle = theme.select;
  context.globalAlpha = typed.isActive ? SELECTION_ALPHA : SELECTION_ALPHA / 2;

  for (const [line, start, end] of listStretches(view, [typed.start, typed.end])) {
    const [top, bottom] = toSpan(line);

    context.fillRect(start, top, end - start, bottom - top);
  }

  context.globalAlpha = 1;
}

/**
 * @description
 * Draw a line under what an input method composes
 *
 * @param view - What is drawn with
 * @param composed - The part of the text
 */
function paintComposed(view: ITypingView, composed: TTextRange): void {
  const { context, frame, theme, toSpan } = view;
  const line = getLineWidth(frame.ratio);

  for (const [index, start, end] of listStretches(view, composed)) {
    const [, bottom] = toSpan(index);

    context.fillStyle = theme.casing;
    context.fillRect(start, bottom - line, end - start, line * 3);
    context.fillStyle = theme.select;
    context.fillRect(start, bottom, end - start, line);
  }
}

/**
 * @description
 * Draw a mark where each code stands, a small triangle on the top of its line. A new line has none, since the next line says it,
 * and neither has a code that is written out.
 *
 * @param view - What is drawn with
 * @param written - The codes that are written out, or null when none is
 */
function paintMarks(view: ITypingView, written: IWritten | null): void {
  const { context, frame, shown, theme, toSpan, toX, typed } = view;
  const line = getLineWidth(frame.ratio);
  const size = toDevicePixels(MARK_SIZE, frame.ratio);
  const first = typed.start - (written?.before ?? []).reduce((sum, { text }) => sum + text.length, 0);
  const last = typed.end + (written?.after ?? []).reduce((sum, { text }) => sum + text.length, 0);

  for (const { end, isBreak, isStray, kind, start } of typed.codes) {
    if (isBreak || kind === ETokenKind.NEW_LINE || (written !== null && start >= first && end <= last)) {
      continue;
    }

    const stand = standAt(shown, start);
    const x = toX(stand.x);
    const [tip] = toSpan(stand.line);

    for (const [color, edge] of [[theme.casing, line], [isStray || kind === null ? theme.wrong : theme.select, 0]] as const) {
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(x - size - edge, tip - size - line - edge);
      context.lineTo(x + size + edge, tip - size - line - edge);
      context.lineTo(x, tip + edge);
      context.closePath();
      context.fill();
    }
  }
}

/**
 * @description
 * Draw the caret, from the top of its line to that of the next, with a dark line around it that has it seen over anything
 *
 * @param view - What is drawn with
 * @param x - Where it is across, in device pixels
 * @param span - The top and the bottom of its line, in device pixels
 */
function paintCaret(view: ITypingView, x: number, span: readonly [top: number, bottom: number]): void {
  const { context, frame, theme } = view;
  const line = getLineWidth(frame.ratio);
  const width = toDevicePixels(CARET_WIDTH, frame.ratio);
  const [top, bottom] = span;

  context.fillStyle = theme.casing;
  context.fillRect(x - line, top - line, width + line * 2, bottom - top + line * 2);
  context.fillStyle = theme.select;
  context.fillRect(x, top, width, bottom - top);
}

/**
 * @description
 * Write out the codes at the caret, on a label with the caret drawn through it: they are before it or after it as they are in the text. One that is selected
 * is turned around, its words in the color of the label. What the game has nothing for lies on red.
 *
 * It stands over the line, and under the last of several lines, so that it covers nothing of a text of one line or two. Where there is no room it is on the other side,
 * and it never goes past the edge of the stage.
 *
 * @param view - What is drawn with
 * @param written - The codes
 * @param x - Where the caret is across, in device pixels
 * @param line - The number of its line
 */
function paintWritten(view: ITypingView, written: IWritten, x: number, line: number): void {
  const { context, frame, shown, theme, toSpan, typed } = view;
  const { options, pixels, ratio } = frame;
  const { after, before, selected } = written;
  const edge = getLineWidth(ratio);
  const width = toDevicePixels(CARET_WIDTH, ratio);
  const [top, bottom] = toSpan(line);
  const insets = getRulerInsets(options);
  const size = READOUT_TEXT * ratio;
  const padding = { x: toDevicePixels(LABEL_PADDING.x, ratio), y: toDevicePixels(LABEL_PADDING.y, ratio) };
  const height = Math.round(size * 1.3) + padding.y * 2;

  context.font = `500 ${size}px ${CODE_FONT}`;
  context.textAlign = "left";
  context.textBaseline = "middle";

  const measure = (codes: IWritten["before"]): number => codes.reduce((sum, { text }) => sum + Math.ceil(context.measureText(text).width), 0);
  // The caret has room of its own between the two sides.
  const gap = selected === null ? width + edge * 2 : measure([selected]);
  const [left, right] = [measure(before), measure(after)];
  const whole = padding.x * 2 + left + gap + right;

  const wanted = x - left - padding.x - edge;
  const start = Math.max(insets.x * ratio + edge, Math.min(wanted, pixels.width - whole - edge));
  const shift = start - wanted;

  const places = { over: top - height - toDevicePixels(LABEL_GAP.over, ratio), under: bottom + toDevicePixels(LABEL_GAP.under, ratio) };
  const hasRoom = { over: places.over >= insets.y * ratio, under: places.under + height <= pixels.height };
  const isLast = line > 0 && line === shown.lines.length - 1;
  const isUnder = isLast ? hasRoom.under || !hasRoom.over : !hasRoom.over && hasRoom.under;
  const y = isUnder ? places.under : places.over;
  const ground = [...before, ...after, ...selected === null ? [] : [selected]].some(({ isWrong }) => isWrong) ? theme.wrong : theme.readout;

  context.fillStyle = theme.casing;
  context.beginPath();
  context.roundRect(start - edge, y - edge, whole + edge * 2, height + edge * 2, toDevicePixels(4, ratio));
  context.fill();
  context.fillStyle = ground;
  context.beginPath();
  context.roundRect(start, y, whole, height, toDevicePixels(3, ratio));
  context.fill();

  let pen = start + padding.x;

  const write = (text: string, color: string): void => {
    context.fillStyle = color;
    context.fillText(text, pen, y + height / 2 + ratio / 2);
    pen += Math.ceil(context.measureText(text).width);
  };

  before.forEach(({ text }) => write(text, theme.onSelect));

  if (selected !== null) {
    context.fillStyle = theme.onSelect;
    context.fillRect(pen, y + padding.y / 2, gap, height - padding.y);
    write(selected.text, ground);
  }
  else {
    pen += gap;
  }

  after.forEach(({ text }) => write(text, theme.onSelect));

  if (selected === null && typed.isLit) {
    context.fillStyle = theme.onSelect;

    // It goes on into the line, unless the label had to go aside.
    if (shift !== 0) {
      context.fillRect(x + shift, y + padding.y, width, height - padding.y * 2);
    }
    else if (isUnder) {
      context.fillRect(x, bottom, width, y + height - padding.y - bottom);
    }
    else {
      context.fillRect(x, y + padding.y, width, top - y - padding.y);
    }
  }
}

/**
 * @description
 * Draw what shows of the typing over a text that is typed right on the canvas: what is selected, the caret, a mark where each code stands,
 * the codes at the caret as they are written, and a line under what an input method composes
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
export function paintTyping(context: CanvasRenderingContext2D, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { ratio, typing: typed } = frame;
  const shown = typed === null ? null : traceTyped(typed, frame);

  if (typed === null || shown === null) {
    return;
  }

  const view: ITypingView = {
    context,
    frame,
    theme,
    typed,
    shown,
    toX: x => worldToDevicePixel(camera, ratio, { x, y: 0 }).x,

    toSpan(index: number): readonly [top: number, bottom: number] {
      const top = shown.lines[index]?.top ?? 0;
      const ends = [top, top + shown.pitch].map(y => worldToDevicePixel(camera, ratio, { x: 0, y }).y);

      return [Math.min(...ends), Math.max(...ends)];
    },
  };

  const written = readWritten(typed);
  const stand = standAt(shown, typed.isBackward || written?.selected !== undefined ? typed.start : typed.end);
  const x = view.toX(stand.x);

  if (typed.start !== typed.end && typed.isColored) {
    paintColored(view);
  }
  else if (typed.start !== typed.end) {
    paintSelection(view);
  }

  if (typed.composed !== null) {
    paintComposed(view, typed.composed);
  }

  paintMarks(view, written);

  if (typed.start === typed.end && typed.isLit) {
    paintCaret(view, x, view.toSpan(stand.line));
  }

  if (written !== null) {
    paintWritten(view, written, x, stand.line);
  }
}
