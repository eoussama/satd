import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { IDisplayList, IDisplaySummary, IScreen, TKeyNames } from "../types/index.ts";

import { DEFAULT_KEY_NAMES } from "../consts/index.ts";
import { countCommands, getRuns } from "./run.helper.ts";
import { layoutScreenFrom } from "./screen-layout.helper.ts";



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
 * Sprites and model previews share 200 texture slots. The client draws one that is left without a slot as text:
 * its box is painted at once, and its prints go through the font buffer like any other, which empties the buffer
 * of the text it holds and is emptied of them in its turn. See what the list tells of each TextDraw.
 * A sprite whose text names no texture is not painted.
 * See docs/rendering/order.md and "Which kind it is" in docs/rendering/properties.md.
 *
 * @param textdraws - The TextDraws that are shown, in the order a script creates them
 * @param data - The widths of the glyphs, as a fonts.dat gives them
 * @param screen - The screen the TextDraws are drawn on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @returns The display list of the screen
 */
export function buildDisplayList(textdraws: ReadonlyArray<ITextDraw>, data: IFontData, screen: IScreen, keyNames: TKeyNames = DEFAULT_KEY_NAMES): IDisplayList {
  return layoutScreenFrom(null, textdraws, data, screen, keyNames).list;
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

  let total = 0;

  for (const run of getRuns(list)) {
    const count = countCommands(run);

    quads.set(run.textdrawId, (quads.get(run.textdrawId) ?? 0) + count);
    total += count;
  }

  return {
    quads: total,
    flushes: list.flushes.length,
    textdraws: list.textdraws.map(textdraw => ({ id: textdraw.id, quads: quads.get(textdraw.id) ?? 0 })),
  };
}
