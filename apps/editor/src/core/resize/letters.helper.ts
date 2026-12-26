import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { IInsets, ISize } from "@satd/viewport";

import type { ILettersExtent } from "../types/resize.type.ts";

import { ELayoutKind, EPrintKind, getPixelsPerUnit, layoutTextDraw, toFontState, toTextPosition } from "@satd/layout";
import { CANVAS_WIDTH, EAlignment, isTextFont } from "@satd/model";
import { toDrawnRectangles, unite } from "../textdraw/letters.helper.ts";
import { toSentTextDraw } from "../textdraw/sent.helper.ts";



/**
 * @description
 * Lay out a text as it is written for the server, or nothing when the TextDraw is no text or the client creates nothing for it
 *
 * @param textdraw - The TextDraw
 * @param data - The widths of the glyphs
 * @param screen - The target screen, in pixels
 * @returns The layout of the text, or null
 */
export function layoutLetters(textdraw: ITextDraw, data: IFontData, screen: ISize): TNullable<ITextLayout> {
  const layout = isTextFont(textdraw.font) ? layoutTextDraw(toSentTextDraw(textdraw), data, screen) : null;

  return layout?.kind === ELayoutKind.TEXT ? layout : null;
}

/**
 * @description
 * Count the lines the game breaks a text into
 *
 * @param textdraw - The text
 * @param data - The widths of the glyphs
 * @param screen - The target screen, in pixels
 * @returns How many there are, none for what is no text
 */
export function countLines(textdraw: ITextDraw, data: IFontData, screen: ISize): number {
  return layoutLetters(textdraw, data, screen)?.lines.length ?? 0;
}

/**
 * @description
 * Check if every line of a text starts and ends on the screen. The game draws no letter whose pen is off it,
 * so what shows of a text that is not whole says nothing of how large it is.
 *
 * @param textdraw - The text
 * @param layout - Its layout
 * @param screen - The target screen, in pixels
 * @returns True if the game draws all of its letters, false otherwise
 */
function isWhole(textdraw: ITextDraw, layout: ITextLayout, screen: ISize): boolean {
  return layout.lines.every(({ x, y, width }) => {
    const end = textdraw.alignment === EAlignment.LEFT ? width : x + width;

    return y >= 0 && y <= screen.height && Math.min(x, end) >= 0 && Math.max(x, end) <= screen.width;
  });
}

/**
 * @description
 * Bring a text to where all of it shows, breaking its lines where they broke: near the top of the screen,
 * and at the side its lines start from. A text aligned to the right stays where it is across,
 * since its lines wrap where they reach the left of the screen.
 *
 * @param textdraw - The text
 * @returns The same text, elsewhere
 */
function toMiddle(textdraw: ITextDraw): ITextDraw {
  const { alignment, position, textSize } = textdraw;
  const x = alignment === EAlignment.LEFT ? 1 : alignment === EAlignment.CENTER ? CANVAS_WIDTH / 2 : position.x;

  return {
    ...textdraw,
    position: { x, y: 1 },
    textSize: alignment === EAlignment.LEFT ? { x: textSize.x - position.x + x, y: textSize.y } : textSize,
  };
}

/**
 * @description
 * Measure what the letters of a text take on a screen, from the layout: the rectangle around its lines without their shadow
 * or outline, counted from where the text is anchored. It grows with the letter size and with nothing else,
 * which is what lets a handle find the letter size a rectangle asks for.
 * A text of which the game drops letters, because they start off the screen, is measured where it drops none.
 *
 * @param textdraw - The text
 * @param data - The widths of the glyphs
 * @param screen - The target screen, in pixels
 * @returns What its letters take, or null when the game draws none
 */
export function measureLetters(textdraw: ITextDraw, data: IFontData, screen: ISize): TNullable<ILettersExtent> {
  const placed = layoutLetters(textdraw, data, screen);
  const isPlacedWhole = placed === null || isWhole(textdraw, placed, screen);
  const measured = isPlacedWhole ? textdraw : toMiddle(textdraw);
  const layout = isPlacedWhole ? placed : layoutLetters(measured, data, screen);
  const lines = layout?.prints.filter(print => print.kind === EPrintKind.LINE) ?? [];
  const around = unite(lines.flatMap(print => toDrawnRectangles(print, textdraw.font, data)));

  if (around === null) {
    return null;
  }

  const anchor = toTextPosition(measured.position, screen);

  return {
    rect: { x: around.x - anchor.x, y: around.y - anchor.y, width: around.width, height: around.height },
    hasButtons: lines.some(print => print.buttons.length > 0),
  };
}

/**
 * @description
 * Tell how far the shadow or the outline of a text reaches past its letters on each side
 * (docs/rendering/outline-shadow.md): an outline as far on all of them, a shadow to the right and down, or to the left and up
 * when it is below zero
 *
 * @param textdraw - The text
 * @param data - The widths of the glyphs
 * @param screen - The target screen, in pixels
 * @returns How far it reaches, in pixels of the screen
 */
export function getCopyMargin(textdraw: ITextDraw, data: IFontData, screen: ISize): IInsets {
  const unit = getPixelsPerUnit(screen);
  const state = toFontState(textdraw, data, screen);
  const outline = Math.abs(state?.outline ?? 0);
  const shadow = state?.shadow ?? 0;

  return {
    left: Math.max(outline, -shadow) * unit.x,
    top: Math.max(outline, -shadow) * unit.y,
    right: Math.max(outline, shadow) * unit.x,
    bottom: Math.max(outline, shadow) * unit.y,
  };
}
