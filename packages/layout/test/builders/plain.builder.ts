import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { TFlushCause } from "../../src/enums/flush-cause.enum.ts";
import type { TCommand } from "../../src/types/command.type.ts";
import type { IDisplayList, IDrawnTextDraw } from "../../src/types/display-list.type.ts";
import type { IFlush } from "../../src/types/flush.type.ts";
import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { IHeldPrint } from "../../src/types/held-print.type.ts";
import type { TKeyNames } from "../../src/types/key-names.type.ts";
import type { IPreviewLayout, ISpriteLayout, ITextLayout } from "../../src/types/layout.type.ts";
import type { IRectangle } from "../../src/types/rectangle.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { isDefined, isNil } from "@eoussama/core";
import { encodeText } from "@satd/fonts";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { DEFAULT_KEY_NAMES } from "../../src/consts/text.const.ts";
import { ECommandKind } from "../../src/enums/command-kind.enum.ts";
import { EFlushCause } from "../../src/enums/flush-cause.enum.ts";
import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { getBoxRectangle } from "../../src/helpers/box.helper.ts";
import { getClickArea } from "../../src/helpers/click.helper.ts";
import { toFontState } from "../../src/helpers/font-state.helper.ts";
import { layoutTextDraw } from "../../src/helpers/layout.helper.ts";
import { breakLines } from "../../src/helpers/line.helper.ts";
import { toDrawOrder } from "../../src/helpers/order.helper.ts";
import { paintPrints } from "../../src/helpers/paint.helper.ts";
import { printLine, toFontBuffer } from "../../src/helpers/print.helper.ts";
import { normalizeRectangle } from "../../src/helpers/rectangle.helper.ts";
import { toTextPosition } from "../../src/helpers/screen.helper.ts";
import { findSlotless } from "../../src/helpers/slot.helper.ts";
import { isTextPrinted, toPrintedText } from "../../src/helpers/text.helper.ts";



/*
 * A layout and a display list put together in the plainest way there is, straight from the rules of docs/rendering:
 * every text is broken into lines, every line is printed with printLine, and every print goes through the font buffer,
 * with nothing kept from one time to the next. It is slow, and it is what whatever is quicker is held to.
 */

/**
 * @description
 * Where the game puts a TextDraw, without what shows of a text, which is not worked out here
 */
export type TPlainLayout = Omit<ITextLayout, "extent"> | ISpriteLayout | IPreviewLayout;

/**
 * @description
 * Lay a TextDraw out line by line and glyph by glyph
 *
 * @param textdraw - The TextDraw
 * @param data - The widths of the glyphs
 * @param screen - The screen
 * @param keyNames - The name of the key to show for each action a key token can name
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @param hasSlot - Whether the client holds a texture slot for it
 * @returns The layout, or null for a TextDraw the client does not create
 */
export function layoutPlainly(textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames = DEFAULT_KEY_NAMES, buffer: IFontBuffer = EMPTY_FONT_BUFFER, hasSlot: boolean = true): TNullable<TPlainLayout> {
  const state = toFontState(textdraw, data, screen, keyNames, hasSlot);
  const { bytes } = encodeText(textdraw.text);

  // A picture is one rectangle, which there is no other way to work out.
  if (isNil(state) || bytes.length >= 800) {
    return layoutTextDraw(textdraw, data, screen, keyNames, buffer, hasSlot);
  }

  const text = toPrintedText(bytes, keyNames);
  const position = toTextPosition(textdraw.position, screen);
  const isDrawn = isTextPrinted(text);
  const lines = isDrawn ? breakLines(state, text, position, buffer) : [];
  const last = lines.at(-1);
  const prints = lines.flatMap((line, index) => printLine(state, line, index));
  const box = isDrawn && state.useBox ? { rectangle: getBoxRectangle(state, position, lines.length), color: state.boxColor } : null;
  const [first, ...others] = [...isDefined(box) ? [box] : [], ...prints.flatMap(print => [...print.glyphs, ...print.buttons])].map(drawn => normalizeRectangle(drawn.rectangle));
  const bounds = isDefined(first)
    ? others.reduce((around, rectangle): IRectangle => ({
        left: Math.min(around.left, rectangle.left),
        top: Math.min(around.top, rectangle.top),
        right: Math.max(around.right, rectangle.right),
        bottom: Math.max(around.bottom, rectangle.bottom),
      }), first)
    : null;

  return {
    kind: ELayoutKind.TEXT,
    sheet: state.sheet,
    lines,
    prints,
    box,
    clickArea: textdraw.selectable ? getClickArea(textdraw, screen, hasSlot) : null,
    bounds,
    buffer: isDefined(last) ? toFontBuffer(state, last) : buffer,
  };
}

/**
 * @description
 * Lay the TextDraws of a screen out one after the other, each from the font buffer the one before it left
 *
 * @param textdraws - The TextDraws that are shown, in the order a script creates them
 * @param data - The widths of the glyphs
 * @param screen - The screen
 * @param keyNames - The name of the key to show for each action a key token can name
 * @returns Each TextDraw with its layout, and whether it was left without a texture slot, in the order the game draws them
 */
export function layoutScreenPlainly(textdraws: ReadonlyArray<ITextDraw>, data: IFontData, screen: IScreen, keyNames: TKeyNames = DEFAULT_KEY_NAMES): Array<readonly [textdraw: ITextDraw, layout: TNullable<TPlainLayout>, slotless: boolean]> {
  const ordered = toDrawOrder(textdraws);
  const slotless = new Set(findSlotless(ordered));
  let buffer: IFontBuffer = EMPTY_FONT_BUFFER;

  return ordered.map((textdraw) => {
    const layout = layoutPlainly(textdraw, data, screen, keyNames, buffer, !slotless.has(textdraw));

    buffer = layout?.kind === ELayoutKind.TEXT ? layout.buffer : buffer;

    return [textdraw, layout, slotless.has(textdraw)] as const;
  });
}

/**
 * @description
 * List what the game paints for the TextDraws of a screen, print by print
 *
 * @param textdraws - The TextDraws that are shown, in the order a script creates them
 * @param data - The widths of the glyphs
 * @param screen - The screen
 * @param keyNames - The name of the key to show for each action a key token can name
 * @returns The display list
 */
export function listPlainly(textdraws: ReadonlyArray<ITextDraw>, data: IFontData, screen: IScreen, keyNames: TKeyNames = DEFAULT_KEY_NAMES): IDisplayList {
  const commands: Array<TCommand> = [];
  const flushes: Array<IFlush> = [];
  const drawn: Array<IDrawnTextDraw> = [];
  let held: Array<IHeldPrint> = [];

  const empty = (cause: TFlushCause): void => {
    const painted = paintPrints(held);

    flushes.push({ cause, start: commands.length, end: commands.length + painted.length });
    commands.push(...painted);
    held = [];
  };

  for (const [{ id: textdrawId }, layout, slotless] of layoutScreenPlainly(textdraws, data, screen, keyNames)) {
    if (layout?.kind === ELayoutKind.TEXT) {
      if (isDefined(layout.box)) {
        commands.push({ kind: ECommandKind.RECTANGLE, textdrawId, rectangle: layout.box.rectangle, color: layout.box.color });
      }

      for (const print of layout.prints) {
        if (print.emptiesBuffer) {
          empty(held.some(({ sheet }) => sheet !== layout.sheet) ? EFlushCause.SHEET : EFlushCause.FULL);
        }

        held.push({ textdrawId, sheet: layout.sheet, print });
      }
    }
    else if (layout?.kind === ELayoutKind.PREVIEW) {
      commands.push({ kind: ECommandKind.PREVIEW, textdrawId, rectangle: layout.rectangle, preview: layout.preview, backgroundColor: layout.backgroundColor, color: layout.color });
    }
    else if (isDefined(layout?.name)) {
      commands.push({ kind: ECommandKind.SPRITE, textdrawId, rectangle: layout.rectangle, name: layout.name, color: layout.color });
    }

    drawn.push({ id: textdrawId, clickArea: layout?.clickArea ?? null, slotless: isDefined(layout) && slotless });
  }

  if (held.length > 0) {
    empty(EFlushCause.END);
  }

  return { commands, flushes, textdraws: drawn };
}
