import type { TNullable } from "@eoussama/core";
import type { IRect } from "@satd/viewport";

import type { IContentFrame } from "../types/frame.type.ts";
import type { IShownText, ITyped } from "../types/typing.type.ts";

import { worldToScreenRect } from "@satd/viewport";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { CARET_ROOM, TYPING_TEXT } from "../consts/typing.const.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { createLineMeasure } from "../stage/outline-line.helper.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { readViewMode } from "../view/mode.helper.ts";
import { standAt, traceShown } from "./place.helper.ts";
import { readShownDocument } from "./shown.helper.ts";



/*
 * Where the caret of the text that is typed is on the stage, as the stores are now. It is asked for with every letter by what paints it,
 * by what the pointer does and by the field that has the keyboard, so it is worked out once for each change.
 */

/**
 * @description
 * What was worked out last, with all it was worked out from, or null before the first
 */
let known: TNullable<{ readonly from: ReadonlyArray<unknown>; readonly shown: TNullable<IShownText> }> = null;

/**
 * @description
 * What measures words in the font of the interface, or null until some are
 */
let measure: TNullable<(text: string) => number> = null;

/**
 * @description
 * Measure how wide some words are in the font of the interface
 *
 * @param text - The words
 * @returns The width, where 1 is the size of the font
 */
function measureWords(text: string): number {
  if (measure === null) {
    const context = document.createElement("canvas").getContext("2d");
    const measureLine = createLineMeasure(getComputedStyle(document.body).fontFamily);

    measure = words => context === null ? 0 : measureLine(context, words);
  }

  return measure(text);
}

/**
 * @description
 * Forget how wide words are. The font of the interface may have arrived since they were measured.
 */
export function forgetWidths(): void {
  known = null;
  measure = null;
}

/**
 * @description
 * Tell where a caret stands in the text that is typed, as a frame shows it
 *
 * @param typed - What is typed
 * @param frame - The document as it is drawn, its layout, and the view
 * @returns Where a caret stands, which is the same as the last time where nothing of it changed, or null where there is no text
 */
export function traceTyped(typed: ITyped, frame: Pick<IContentFrame, "document" | "layout" | "mode">): TNullable<IShownText> {
  const { document, layout, mode } = frame;
  const textdraw = document.textdraws.find(({ id }) => id === typed.id);

  if (textdraw === undefined) {
    return null;
  }

  const from = [textdraw, typed.text, typed.cuts.join(" "), layout.layouts.get(typed.id), layout.data, layout.screen.width, layout.screen.height, mode];

  if (known === null || known.from.some((part, index) => part !== from[index])) {
    known = { from, shown: traceShown(textdraw, typed, layout, mode, measureWords) };
  }

  return known.shown;
}

/**
 * @description
 * Read where a caret stands in the text that is typed now
 *
 * @returns Where a caret stands, or null while nothing is typed
 */
export function readShownText(): TNullable<IShownText> {
  const { typed } = useTypingStore.getState();

  return typed === null ? null : traceTyped(typed, { document: readShownDocument(), layout: readScreenLayout(), mode: readViewMode() });
}

/**
 * @description
 * Find the caret on the stage
 *
 * @returns Where it is, in CSS pixels from the corner of the stage, with no width and as high as the line, or null while there is none
 */
export function findCaret(): TNullable<IRect> {
  const { typed } = useTypingStore.getState();
  const shown = readShownText();

  if (typed === null || shown === null) {
    return null;
  }

  const { top, x } = standAt(shown, typed.isBackward ? typed.start : typed.end);

  return worldToScreenRect(useViewStore.getState().camera, { x, y: Math.min(top, top + shown.pitch), width: 0, height: Math.abs(shown.pitch) });
}

/**
 * @description
 * Tell how far something has to go to be between two edges, which is as little as there is to it. Where it does not fit its start is in.
 *
 * @param start - Where it starts
 * @param end - Where it ends
 * @param low - The edge it has to start after
 * @param high - The edge it has to end before
 * @returns How far it goes
 */
function getWayIn(start: number, end: number, low: number, high: number): number {
  return start < low ? low - start : end > high ? Math.max(high - end, low - start) : 0;
}

/**
 * @description
 * Move the canvas as little as shows the caret, a little off the edge of what is seen of the stage. On a tablet that ends where the keyboard starts.
 */
export function revealCaret(): void {
  const caret = findCaret();
  const { options, panBy, stage } = useViewStore.getState();
  const insets = getRulerInsets(options);
  const seen = window.visualViewport;
  const height = seen === null || seen === undefined ? stage.height : Math.min(stage.height, seen.offsetTop + seen.height - stage.y);

  if (caret === null || stage.width <= 0) {
    return;
  }

  const x = getWayIn(caret.x, caret.x, insets.x + CARET_ROOM, stage.width - CARET_ROOM);
  const y = getWayIn(caret.y, caret.y + caret.height, insets.y + CARET_ROOM, height - CARET_ROOM);

  // What is left of less than a pixel is what rounding made of it.
  if (Math.abs(x) >= 1 || Math.abs(y) >= 1) {
    panBy({ x, y });
  }
}

/**
 * @description
 * Have the field stand where the caret is, scrolled to its own, so that an input method opens its window beside the letters that are typed.
 * It never goes past the edge of the stage: a browser would scroll to it, and everything on the stage would be somewhere else.
 *
 * @param field - The field
 */
export function placeField(field: HTMLTextAreaElement): void {
  const caret = findCaret();
  const { stage } = useViewStore.getState();

  if (caret === null) {
    return;
  }

  const height = Math.max(TYPING_TEXT, Math.min(caret.height, stage.height));
  const lines = field.value.slice(0, field.selectionDirection === "backward" ? field.selectionStart : field.selectionEnd).split("\n");

  Object.assign(field.style, {
    left: `${Math.max(0, Math.min(caret.x, stage.width - 1))}px`,
    top: `${Math.max(0, Math.min(caret.y, stage.height - height))}px`,
    height: `${height}px`,
    lineHeight: `${height}px`,
  });

  field.scrollLeft = measureWords(lines.at(-1) ?? "") * TYPING_TEXT;
  field.scrollTop = (lines.length - 1) * height;
}
