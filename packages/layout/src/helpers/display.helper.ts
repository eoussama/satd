import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { TFlushCause } from "../enums/index.ts";
import type {
  IDisplayList,
  IDisplaySummary,
  IDrawnTextDraw,
  IFlush,
  IFontBuffer,
  IHeldPrint,
  IPreviewLayout,
  IScreen,
  ISpriteLayout,
  ITextLayout,
  TCommand,
  TKeyNames,
} from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { encodeText } from "@satd/fonts";

import { EMPTY_FONT_BUFFER } from "../consts/index.ts";
import { ECommandKind, EFlushCause, ELayoutKind } from "../enums/index.ts";
import { getClickArea } from "./click.helper.ts";
import { layoutTextDraw } from "./layout.helper.ts";
import { toDrawOrder } from "./order.helper.ts";
import { paintPrints } from "./paint.helper.ts";
import { findSlotless } from "./slot.helper.ts";
import { isTextPrinted, toPrintedText } from "./text.helper.ts";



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
 * Empty the font buffer: paint every print it holds, and note that it was emptied
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param cause - What makes the game empty the buffer
 */
function emptyFontBuffer(pass: IPass, cause: TFlushCause): void {
  const painted = paintPrints(pass.held);

  pass.flushes.push({ cause, start: pass.commands.length, end: pass.commands.length + painted.length });
  pass.commands.push(...painted);
  pass.held = [];
}

/**
 * @description
 * Draw a TextDraw that draws text: paint its box at once, then write its prints to the font buffer,
 * which is emptied first each time a print has to make room or is cut from another sheet than what the buffer holds
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param textdrawId - The id of the TextDraw
 * @param layout - The layout of its text, from the font buffer the pass has reached
 */
function drawText(pass: IPass, textdrawId: string, layout: ITextLayout): void {
  if (isDefined(layout.box)) {
    pass.commands.push({ kind: ECommandKind.RECTANGLE, textdrawId, rectangle: layout.box.rectangle, color: layout.box.color });
  }

  for (const print of layout.prints) {
    if (print.emptiesBuffer) {
      emptyFontBuffer(pass, pass.held.some(held => held.sheet !== layout.sheet) ? EFlushCause.SHEET : EFlushCause.FULL);
    }

    pass.held.push({ textdrawId, sheet: layout.sheet, print });
  }

  pass.buffer = layout.buffer;
}

/**
 * @description
 * Draw a sprite or a model preview that holds a texture slot: paint its picture at once.
 * A sprite whose text names no texture holds a slot with nothing in it, and nothing is painted for it.
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param textdrawId - The id of the TextDraw
 * @param layout - The layout of the sprite or of the model preview
 */
function drawPicture(pass: IPass, textdrawId: string, layout: ISpriteLayout | IPreviewLayout): void {
  const { rectangle, color } = layout;

  if (layout.kind === ELayoutKind.PREVIEW) {
    pass.commands.push({ kind: ECommandKind.PREVIEW, textdrawId, rectangle, preview: layout.preview, backgroundColor: layout.backgroundColor, color });
  }
  else if (isDefined(layout.name)) {
    pass.commands.push({ kind: ECommandKind.SPRITE, textdrawId, rectangle, name: layout.name, color });
  }
}

/**
 * @description
 * Draw a sprite or a model preview that holds no texture slot, the way the client does: as text.
 * The game prints its text in a font that has neither a sheet nor widths, and what that draws cannot be told,
 * so nothing is painted. The text is taken to break into a line at least, as every text does that does not end
 * in a space. Whatever the font buffer holds is text of another sheet to the game, which empties it first.
 * The text the game then writes there is emptied in its turn before the next text of a real font is written,
 * which so finds the buffer empty, and last emptied on a line.
 * See "Which kind it is" in docs/rendering/properties.md.
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param textdraw - The TextDraw
 * @param keyNames - The name of the key to show for each action a key token can name
 */
function drawSlotless(pass: IPass, textdraw: ITextDraw, keyNames: TKeyNames): void {
  if (!isTextPrinted(toPrintedText(encodeText(textdraw.text).bytes, keyNames))) {
    return;
  }

  if (pass.held.length > 0) {
    emptyFontBuffer(pass, EFlushCause.SHEET);
  }

  pass.buffer = EMPTY_FONT_BUFFER;
}

/**
 * @description
 * List what the game paints for the TextDraws of a screen, in the order it paints it.
 * The client draws the TextDraws by id, the global ones before a player's own. A box, a sprite and a model preview
 * are painted at once, in the turn of their TextDraw. Text is not: the game writes every line to its font buffer,
 * after the copies that make its shadow or its outline, and paints what the buffer holds when it empties it.
 * It empties it before it writes a print that is cut from another sheet than the text it holds, or that it has
 * no room left for, and once more at the end of the frame for the text that is left, after its screen fade.
 * So the text of a TextDraw lies over its own box, and over every box, sprite and model preview that is drawn
 * before the buffer is next emptied, those of TextDraws with a higher id included.
 * Every TextDraw given is taken to be shown, all of them together, and the font buffer to be empty when the first
 * is drawn, as the game's own 2D pass leaves it. Whether a server can create that many TextDraws is not looked at.
 * Sprites and model previews share 200 texture slots. One that is left without a slot is not painted,
 * and neither is a sprite whose text names no texture. See what the list tells of each TextDraw.
 * See docs/rendering/order.md.
 *
 * @param textdraws - The TextDraws that are shown, in the order a script creates them
 * @param data - The widths of the glyphs, as a fonts.dat gives them
 * @param screen - The screen the TextDraws are drawn on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @returns The display list of the screen
 */
export function buildDisplayList(textdraws: ReadonlyArray<ITextDraw>, data: IFontData, screen: IScreen, keyNames: TKeyNames = {}): IDisplayList {
  const ordered = toDrawOrder(textdraws);
  const slotless = new Set(findSlotless(ordered));
  const pass: IPass = { commands: [], flushes: [], held: [], buffer: EMPTY_FONT_BUFFER };
  const drawn: Array<IDrawnTextDraw> = [];

  for (const textdraw of ordered) {
    const layout = layoutTextDraw(textdraw, data, screen, keyNames, pass.buffer);
    const isSlotless = slotless.has(textdraw);

    if (isNil(layout)) {
      // The client creates nothing for a text of 800 bytes or more.
      drawn.push({ id: textdraw.id, clickArea: null, slotless: false });
    }
    else if (isSlotless) {
      drawSlotless(pass, textdraw, keyNames);
      drawn.push({ id: textdraw.id, clickArea: textdraw.selectable ? getClickArea(textdraw, screen, false) : null, slotless: true });
    }
    else {
      if (layout.kind === ELayoutKind.TEXT) {
        drawText(pass, textdraw.id, layout);
      }
      else {
        drawPicture(pass, textdraw.id, layout);
      }

      drawn.push({ id: textdraw.id, clickArea: layout.clickArea, slotless: false });
    }
  }

  if (pass.held.length > 0) {
    emptyFontBuffer(pass, EFlushCause.END);
  }

  return { commands: pass.commands, flushes: pass.flushes, textdraws: drawn };
}

/**
 * @description
 * Sum a display list up in numbers an editor can show: how many quads the game paints for the screen
 * and for each of its TextDraws, and how many times it empties its font buffer.
 * An outline makes nine quads of every glyph and a shadow two, so a few outlined texts weigh more than many boxes.
 * See "What it costs" in docs/rendering/outline-shadow.md.
 *
 * @param list - The display list of the screen
 * @returns The numbers of the list
 */
export function summarizeDisplayList(list: IDisplayList): IDisplaySummary {
  const quads = new Map<string, number>();

  for (const command of list.commands) {
    quads.set(command.textdrawId, (quads.get(command.textdrawId) ?? 0) + 1);
  }

  return {
    quads: list.commands.length,
    flushes: list.flushes.length,
    textdraws: list.textdraws.map(textdraw => ({ id: textdraw.id, quads: quads.get(textdraw.id) ?? 0 })),
  };
}
