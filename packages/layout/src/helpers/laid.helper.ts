import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { IFontBuffer, ILaidTextDraw, ILine, IScreen, ITextLayout, ITextPlace, TCommand, TKeyNames, TLayout } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { TILDE_BYTE } from "@satd/fonts";
import { isTextFont } from "@satd/model";

import { EMPTY_FONT_BUFFER, NO_KEY_NAMES } from "../consts/index.ts";
import { ECommandKind, ELayoutKind } from "../enums/index.ts";
import { getClickArea } from "./click.helper.ts";
import { layoutWhole, standText, toTextLayout } from "./layout.helper.ts";
import { cutPieces } from "./piece.helper.ts";
import { toFontBuffer } from "./print.helper.ts";
import { normalizeRectangle } from "./rectangle.helper.ts";
import { toSpriteRectangle } from "./sprite.helper.ts";



/**
 * @description
 * Check if a TextDraw is another one moved elsewhere: nothing of the two that a layout is made from differs but the position,
 * and the x of the text size of a text, which is a place as well: the edge its lines wrap at
 *
 * @param previous - The TextDraw as it was
 * @param next - The TextDraw as it is
 * @returns True if the layout of the first can be carried over to the second, false otherwise
 */
export function isMovedTextDraw(previous: ITextDraw, next: ITextDraw): boolean {
  return previous.text === next.text
    && previous.font === next.font
    && previous.alignment === next.alignment
    && previous.letterSize.x === next.letterSize.x
    && previous.letterSize.y === next.letterSize.y
    && previous.textSize.y === next.textSize.y
    && (isTextFont(next.font) || previous.textSize.x === next.textSize.x)
    && previous.color === next.color
    && previous.useBox === next.useBox
    && previous.boxColor === next.boxColor
    && previous.shadow === next.shadow
    && previous.outline === next.outline
    && previous.backgroundColor === next.backgroundColor
    && previous.proportional === next.proportional
    && previous.selectable === next.selectable
    && previous.preview === next.preview;
}

/**
 * @description
 * Check if two TextDraws are the same one but for what the game never sees, such as its name in the editor
 *
 * @param previous - The TextDraw as it was
 * @param next - The TextDraw as it is
 * @returns True if the layout of the first is that of the second, false otherwise
 */
function isSameTextDraw(previous: ITextDraw, next: ITextDraw): boolean {
  return previous === next || (
    previous.id === next.id
    && previous.position.x === next.position.x
    && previous.position.y === next.position.y
    && previous.textSize.x === next.textSize.x
    && isMovedTextDraw(previous, next)
  );
}

/**
 * @description
 * Check if the game's font buffer is in the same state at two moments
 *
 * @param first - The buffer at one moment
 * @param second - The buffer at another
 * @returns True if nothing tells the two apart, false otherwise
 */
function isSameFontBuffer(first: IFontBuffer, second: IFontBuffer): boolean {
  return first === second
    || (first.used === second.used && first.sheet === second.sheet && first.endsOnCopy === second.endsOnCopy && first.emptiedOnCopy === second.emptiedOnCopy);
}

/**
 * @description
 * Check if the lines and the glyphs of a text are the same whatever the font buffer holds when the game reaches it.
 * They are unless a line has a token, which can change the color the next line starts in by what the buffer held,
 * or has no byte at all, which the game prints a glyph for or not by where the line stands in the buffer.
 *
 * @param lines - The lines of the text
 * @returns True if no line of it has a token or is without a byte, false otherwise
 */
function isSteady(lines: ReadonlyArray<ILine>): boolean {
  return lines.every(line => line.bytes.length > 0 && !line.bytes.includes(TILDE_BYTE));
}

/**
 * @description
 * Give the layout of a steady text as it is when the game reaches it with another font buffer.
 * Only what the buffer decides is worked out anew: what each line finds there, and what the text leaves.
 *
 * @param layout - The layout of the text, as it was laid out for another buffer
 * @param place - Where the text stands
 * @param buffer - The font buffer, as the text finds it now
 * @returns The layout of the text for that buffer
 */
function rebufferText(layout: ITextLayout, place: ITextPlace, buffer: IFontBuffer): ITextLayout {
  let found = buffer;

  const lines = layout.lines.map((last): ILine => {
    const line = { ...last, buffer: found };

    found = toFontBuffer(place.state, line);

    return line;
  });

  return toTextLayout(place, lines, layout.box, layout.clickArea, found);
}

/**
 * @description
 * Tell what the game paints for a TextDraw at once, in its turn: the box of a text, a sprite whose text names a texture,
 * or a model preview. The lines of a text are not painted then: they wait in the font buffer.
 *
 * @param textdrawId - The id of the TextDraw
 * @param layout - Where the game puts it
 * @returns The command that paints it, or null when nothing of it is painted at once
 */
function toImmediate(textdrawId: string, layout: TNullable<TLayout>): TNullable<TCommand> {
  if (isNil(layout)) {
    return null;
  }

  if (layout.kind === ELayoutKind.TEXT) {
    return isDefined(layout.box) ? { kind: ECommandKind.RECTANGLE, textdrawId, rectangle: layout.box.rectangle, color: layout.box.color } : null;
  }

  const { rectangle, color } = layout;

  if (layout.kind === ELayoutKind.PREVIEW) {
    return { kind: ECommandKind.PREVIEW, textdrawId, rectangle, preview: layout.preview, backgroundColor: layout.backgroundColor, color };
  }

  // A sprite whose text names no texture holds a slot with nothing in it, and nothing is painted for it.
  return isDefined(layout.name) ? { kind: ECommandKind.SPRITE, textdrawId, rectangle, name: layout.name, color } : null;
}

/**
 * @description
 * Carry the layout of a TextDraw over to where the TextDraw was moved
 *
 * @param last - The TextDraw as it was laid out where it was
 * @param textdraw - The TextDraw, where it is now
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @returns Its layout, with where its text stands
 */
function moveLayout(last: ILaidTextDraw, textdraw: ITextDraw, buffer: IFontBuffer): readonly [layout: TNullable<TLayout>, place: TNullable<ITextPlace>] {
  const { screen, hasSlot, layout, place } = last;
  const clickArea = textdraw.selectable ? getClickArea(textdraw, screen, hasSlot) : null;

  if (isDefined(place)) {
    return standText(place.read, textdraw, clickArea, buffer);
  }

  if (isNil(layout) || layout.kind === ELayoutKind.TEXT) {
    return [layout, null];
  }

  const rectangle = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);

  return [{ ...layout, rectangle, clickArea, bounds: normalizeRectangle(rectangle) }, null];
}

/**
 * @description
 * Lay a TextDraw out from what it was laid out as the last time: what layoutTextDraw gives for it, to the last digit,
 * in a part of the time where only a little of it changed.
 * A TextDraw that is the same one, and finds the same font buffer, stays as it was. One that finds another buffer
 * keeps its lines and its glyphs unless they hang on the buffer. One that was only moved, as a drag does it with every move
 * of the pointer, is not read again: its lines are broken where it is now, and the pen is taken along them.
 * Anything else, and a TextDraw that was not laid out before, is laid out afresh.
 *
 * @param last - The TextDraw as it was laid out the last time, or null when it was not
 * @param textdraw - The TextDraw as it is now
 * @param data - The widths of the glyphs, as a fonts.dat gives them
 * @param screen - The screen to lay it out on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @param hasSlot - Whether the client holds a texture slot for it, which only a sprite or a model preview can lack
 * @returns The TextDraw as it is laid out, to lay it out from the next time
 */
export function layoutTextDrawFrom(last: TNullable<ILaidTextDraw>, textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames = NO_KEY_NAMES, buffer: IFontBuffer = EMPTY_FONT_BUFFER, hasSlot: boolean = true): ILaidTextDraw {
  const kept = isDefined(last) && last.data === data && last.keyNames === keyNames && last.hasSlot === hasSlot && last.screen.width === screen.width && last.screen.height === screen.height
    ? last
    : null;
  const isSame = isDefined(kept) && isSameTextDraw(kept.textdraw, textdraw);

  // Only a text reads the font buffer. A sprite and a model preview are where they are whatever it holds.
  if (isDefined(kept) && isSame && (isNil(kept.place) || isSameFontBuffer(kept.buffer, buffer))) {
    return kept.textdraw === textdraw ? kept : { ...kept, textdraw };
  }

  const isRebuffered = isDefined(kept) && isSame && kept.layout?.kind === ELayoutKind.TEXT && isSteady(kept.layout.lines);
  const [layout, place] = isRebuffered && isDefined(kept.place) && kept.layout?.kind === ELayoutKind.TEXT
    ? [rebufferText(kept.layout, kept.place, buffer), kept.place]
    : isDefined(kept) && isMovedTextDraw(kept.textdraw, textdraw)
      ? moveLayout(kept, textdraw, buffer)
      : layoutWhole(textdraw, data, screen, keyNames, buffer, hasSlot);
  const laid: ILaidTextDraw = {
    textdraw,
    data,
    screen,
    keyNames,
    hasSlot,
    buffer,
    layout,
    immediate: toImmediate(textdraw.id, layout),
    drawn: { id: textdraw.id, clickArea: layout?.clickArea ?? null, slotless: isDefined(layout) && !hasSlot },
    place,
    pieces: null,
  };

  // The glyphs of a text that only finds another buffer are where they were, and most of its runs are the ones it had.
  if (isRebuffered && isDefined(kept.pieces)) {
    laid.pieces = cutPieces(laid, kept.pieces);
  }

  return laid;
}
