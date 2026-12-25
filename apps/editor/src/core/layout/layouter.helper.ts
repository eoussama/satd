import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IDrawnTextDraw, IFlush, IFontBuffer, IHeldPrint, ILine, IPrint, ITextLayout, TCommand, TFlushCause, TLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { ISize } from "@satd/viewport";

import type { ILayouter, IScreenLayout } from "../types/layout.type.ts";

import { TILDE_BYTE } from "@satd/fonts";
import {
  ECommandKind,
  EFlushCause,
  ELayoutKind,
  EMPTY_FONT_BUFFER,
  EPrintKind,
  findSlotless,
  isFontBufferEmptied,
  layoutTextDraw,
  paintPrints,
  toDrawOrder,
  writeFontBuffer,
} from "@satd/layout";
import { isTextFont, MAX_TEXTURES } from "@satd/model";



/**
 * @description
 * What is kept of a TextDraw from one layout to the next: where the game puts it, and what that was worked out from.
 * A TextDraw never changes: one that is edited is another TextDraw, and is laid out afresh.
 */
interface ILaid {

  /**
   * @description
   * The widths of the glyphs it was laid out with
   */
  readonly data: IFontData;

  /**
   * @description
   * The width of the screen it was laid out on, in pixels
   */
  readonly width: number;

  /**
   * @description
   * The height of the screen it was laid out on, in pixels
   */
  readonly height: number;

  /**
   * @description
   * Whether the client held a texture slot for it
   */
  readonly hasSlot: boolean;

  /**
   * @description
   * The game's font buffer as it found it
   */
  readonly buffer: IFontBuffer;

  /**
   * @description
   * Where the game puts it, or null if the client creates nothing for it
   */
  readonly layout: TNullable<TLayout>;

  /**
   * @description
   * What the game paints for it at once, in its turn: its box, its sprite or its model preview, or null when it paints nothing then
   */
  readonly immediate: TNullable<TCommand>;

  /**
   * @description
   * What the display list tells of it
   */
  readonly drawn: IDrawnTextDraw;

  /**
   * @description
   * Whether its lines and its glyphs are the same whatever the font buffer holds when the game reaches it.
   * They are unless a line has a token, which can change the color the next line starts in by what the buffer held,
   * or has no byte at all, which the game prints a glyph for or not by where the line stands in the buffer.
   */
  readonly isSteady: boolean;
}

/**
 * @description
 * What the game painted one of the times it emptied its font buffer, kept under the first print the buffer held
 */
interface IPainted {

  /**
   * @description
   * The prints the buffer held, in the order the game wrote them
   */
  readonly prints: ReadonlyArray<IPrint>;

  /**
   * @description
   * What the game painted for them, in the order it painted it
   */
  readonly commands: ReadonlyArray<TCommand>;
}

/**
 * @description
 * How far the game is into the TextDraws of a screen: what it has painted, and what it still holds back
 */
interface IPass {

  /**
   * @description
   * What it has painted so far, in order
   */
  readonly commands: Array<TCommand>;

  /**
   * @description
   * Each time it has emptied its font buffer so far
   */
  readonly flushes: Array<IFlush>;

  /**
   * @description
   * The prints its font buffer holds, in the order it wrote them
   */
  held: Array<IHeldPrint>;

  /**
   * @description
   * Its font buffer, as the next text it prints finds it
   */
  buffer: IFontBuffer;
}

/**
 * @description
 * Check if the game's font buffer is in the same state at two moments
 *
 * @param first - The buffer at one moment
 * @param second - The buffer at another
 * @returns True if nothing tells the two apart, false otherwise
 */
function isSameBuffer(first: IFontBuffer, second: IFontBuffer): boolean {
  return first === second
    || (first.used === second.used && first.sheet === second.sheet && first.endsOnCopy === second.endsOnCopy && first.emptiedOnCopy === second.emptiedOnCopy);
}

/**
 * @description
 * Check if the lines and the glyphs of a text are the same whatever the font buffer holds when the game reaches it
 *
 * @param layout - The layout of the text
 * @returns True if no line of it has a token or is without a byte, false otherwise
 */
function isSteadyText(layout: ITextLayout): boolean {
  return layout.lines.every(line => line.bytes.length > 0 && !line.bytes.includes(TILDE_BYTE));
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
  if (layout === null) {
    return null;
  }

  if (layout.kind === ELayoutKind.TEXT) {
    return layout.box === null ? null : { kind: ECommandKind.RECTANGLE, textdrawId, rectangle: layout.box.rectangle, color: layout.box.color };
  }

  if (layout.kind === ELayoutKind.PREVIEW) {
    return { kind: ECommandKind.PREVIEW, textdrawId, rectangle: layout.rectangle, preview: layout.preview, backgroundColor: layout.backgroundColor, color: layout.color };
  }

  return layout.name === null ? null : { kind: ECommandKind.SPRITE, textdrawId, rectangle: layout.rectangle, name: layout.name, color: layout.color };
}

/**
 * @description
 * Give the layout of a text as it is when the game reaches it with another font buffer, without laying it out again.
 * Only what the buffer decides is worked out anew, by the rules the layout package goes by: the buffer each line finds,
 * whether the game empties it before each print, and the buffer the text leaves.
 * A print the game empties the buffer for as it did before is kept as it is, so that what was painted for it is too.
 *
 * WORKAROUND: @satd/layout lays a text out whole or not at all. It has no way to give a layout another font buffer,
 * so a letter typed in one text had every text after it laid out again, each for a buffer a few bytes fuller.
 * This is the one place the editor follows the buffer by itself, and only for a text that is steady.
 *
 * @param layout - The layout of a steady text, as the game laid it out for another buffer
 * @param buffer - The font buffer, as the text finds it now
 * @returns The layout of the text for that buffer
 */
function rebuffer(layout: ITextLayout, buffer: IFontBuffer): ITextLayout {
  const lines: Array<ILine> = [];
  let found = buffer;

  const prints = layout.prints.map((print) => {
    const line = layout.lines[print.line];

    if (line === undefined) {
      return print;
    }

    // The first print of a line is where the line finds the buffer.
    lines[print.line] ??= { ...line, buffer: found };

    const emptiesBuffer = isFontBufferEmptied(found, layout.sheet, line.size);

    found = writeFontBuffer(found, layout.sheet, line.size, line.bytes.length, print.kind !== EPrintKind.LINE);

    return emptiesBuffer === print.emptiesBuffer ? print : { ...print, emptiesBuffer };
  });

  return { ...layout, lines, prints, buffer: found };
}

/**
 * @description
 * Create what lays a document out on a screen the way the game does, and lays out only what changed since the last time.
 * It goes through the TextDraws as buildDisplayList of the layout package does, by the same rules and with its helpers,
 * and gives the same display list. What differs is what it keeps:
 *
 * - The layout of each TextDraw, for as long as the TextDraw lives. One that was not edited is laid out again only
 *   when the widths, the screen, its texture slot or the font buffer it finds are no longer what they were.
 * - What the game painted each time it emptied its font buffer, for as long as the buffer held the same prints.
 *
 * So an edit to one TextDraw of thousands lays that one out, and the rest of the list is put together from what is kept.
 * A TextDraw that is hidden in the editor is left out of the list, and is laid out by itself: it is where it would be.
 *
 * @returns The layouter
 */
export function createLayouter(): ILayouter {
  const shown = new WeakMap<ITextDraw, ILaid>();
  const alone = new WeakMap<ITextDraw, ILaid>();
  const painted = new WeakMap<IPrint, IPainted>();

  /**
   * @description
   * Lay a TextDraw out, or take what is kept of it when nothing it was laid out from has changed
   *
   * @param kept - What is kept of each TextDraw: in its turn among the others, or by itself
   * @param textdraw - The TextDraw
   * @param data - The widths of the glyphs
   * @param screen - The screen, in pixels
   * @param buffer - The game's font buffer, as the TextDraw finds it
   * @param hasSlot - Whether the client holds a texture slot for it
   * @returns What is kept of the TextDraw from now on
   */
  const read = (kept: WeakMap<ITextDraw, ILaid>, textdraw: ITextDraw, data: IFontData, screen: ISize, buffer: IFontBuffer, hasSlot: boolean): ILaid => {
    const last = kept.get(textdraw);
    const isFresh = last !== undefined && last.data === data && last.width === screen.width && last.height === screen.height && last.hasSlot === hasSlot;

    // Only a text reads the font buffer. A sprite and a model preview are where they are whatever it holds.
    if (isFresh && (last.layout?.kind !== ELayoutKind.TEXT || isSameBuffer(last.buffer, buffer))) {
      return last;
    }

    const layout = isFresh && last.layout?.kind === ELayoutKind.TEXT && last.isSteady
      ? rebuffer(last.layout, buffer)
      : layoutTextDraw(textdraw, data, screen, {}, buffer, hasSlot);

    const laid: ILaid = {
      data,
      width: screen.width,
      height: screen.height,
      hasSlot,
      buffer,
      layout,
      immediate: toImmediate(textdraw.id, layout),
      drawn: { id: textdraw.id, clickArea: layout?.clickArea ?? null, slotless: layout !== null && !hasSlot },
      isSteady: layout?.kind === ELayoutKind.TEXT && isSteadyText(layout),
    };

    kept.set(textdraw, laid);

    return laid;
  };

  /**
   * @description
   * Empty the font buffer of a pass: paint every print it holds, and note that it was emptied.
   * What was painted the last time the buffer held the same prints is painted again as it was.
   *
   * @param pass - How far the game is into the TextDraws of the screen
   * @param cause - What makes the game empty the buffer
   */
  const empty = (pass: IPass, cause: TFlushCause): void => {
    const [first] = pass.held;
    const last = first === undefined ? undefined : painted.get(first.print);
    const isKept = last !== undefined && last.prints.length === pass.held.length && pass.held.every((held, index) => held.print === last.prints[index]);
    const commands = isKept ? last.commands : paintPrints(pass.held);

    if (!isKept && first !== undefined) {
      painted.set(first.print, { prints: pass.held.map(held => held.print), commands });
    }

    pass.flushes.push({ cause, start: pass.commands.length, end: pass.commands.length + commands.length });

    for (const command of commands) {
      pass.commands.push(command);
    }

    pass.held = [];
  };

  /**
   * @description
   * Find the sprites and the model previews the client has no texture slot left for.
   * The layout package tells which, and it is only asked when there are more of them than there are slots.
   *
   * @param ordered - The TextDraws that are shown, in the order the game draws them
   * @returns The ones that are left without a slot
   */
  const readSlotless = (ordered: ReadonlyArray<ITextDraw>): ReadonlySet<ITextDraw> => {
    let pictures = 0;

    for (const textdraw of ordered) {
      pictures += isTextFont(textdraw.font) ? 0 : 1;
    }

    return new Set(pictures > MAX_TEXTURES ? findSlotless(ordered) : []);
  };

  return {
    layout(textdraws: ReadonlyArray<ITextDraw>, hidden: ReadonlySet<string>, data: IFontData, screen: ISize): IScreenLayout {
      const ordered = toDrawOrder(hidden.size === 0 ? textdraws : textdraws.filter(textdraw => !hidden.has(textdraw.id)));
      const unserved = readSlotless(ordered);
      const pass: IPass = { commands: [], flushes: [], held: [], buffer: EMPTY_FONT_BUFFER };
      const layouts = new Map<string, TNullable<TLayout>>();
      const drawn: Array<IDrawnTextDraw> = [];
      const slotless = new Set<string>();
      let slots = 0;

      for (const textdraw of ordered) {
        const laid = read(shown, textdraw, data, screen, pass.buffer, !unserved.has(textdraw));
        const { layout } = laid;

        layouts.set(textdraw.id, layout);
        drawn.push(laid.drawn);

        if (laid.drawn.slotless) {
          slotless.add(textdraw.id);
        }

        if (laid.immediate !== null) {
          pass.commands.push(laid.immediate);
        }

        if (layout?.kind === ELayoutKind.TEXT) {
          // The game writes each print to its font buffer, which it empties first when the print is cut from another sheet
          // than what the buffer holds, or has no room left there.
          for (const print of layout.prints) {
            if (print.emptiesBuffer) {
              empty(pass, pass.held.some(held => held.sheet !== layout.sheet) ? EFlushCause.SHEET : EFlushCause.FULL);
            }

            pass.held.push({ textdrawId: textdraw.id, sheet: layout.sheet, print });
          }

          pass.buffer = layout.buffer;
        }
        else if (layout !== null) {
          slots++;
        }
      }

      if (pass.held.length > 0) {
        empty(pass, EFlushCause.END);
      }

      if (hidden.size > 0) {
        for (const textdraw of textdraws) {
          if (hidden.has(textdraw.id)) {
            layouts.set(textdraw.id, read(alone, textdraw, data, screen, EMPTY_FONT_BUFFER, true).layout);
          }
        }
      }

      return {
        data,
        screen,
        list: { commands: pass.commands, flushes: pass.flushes, textdraws: drawn },
        layouts,
        slotless,
        slots,
      };
    },
  };
}
