import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IDisplayList, IScreenLayout as ILaidScreen, TLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { ISize } from "@satd/viewport";

import type { ILayouter, IScreenLayout } from "../types/layout.type.ts";

import { layoutScreenFrom } from "@satd/layout";
import { toSentTextDraw } from "../textdraw/sent.helper.ts";



/**
 * @description
 * Put the layout of a document together from that of what is shown and those of what is hidden.
 * It is made here, apart from what keeps them from one layout to the next, so that it holds on to none before it.
 *
 * @param shown - The TextDraws that are shown, as the game lays them out one after the other
 * @param hidden - Each TextDraw that is hidden, laid out by itself, by its id
 * @returns The layout of the document
 */
function join(shown: ILaidScreen, hidden: ReadonlyMap<string, ILaidScreen>): IScreenLayout {
  // With nothing hidden, as in nearly every document, the layouts are those of the screen.
  const layouts: ReadonlyMap<string, TNullable<TLayout>> = hidden.size === 0
    ? shown.layouts
    : new Map([...shown.layouts, ...Array.from(hidden, ([id, alone]) => [id, alone.layouts.get(id) ?? null] as const)]);

  return {
    data: shown.data,
    screen: shown.screen,
    get list(): IDisplayList {
      return shown.list;
    },
    previews: shown.previews,
    layouts,
    slotless: new Set(shown.textdraws.filter(laid => laid.drawn.slotless).map(laid => laid.textdraw.id)),
    slots: shown.slots,
  };
}

/**
 * @description
 * Create what lays a document out on a screen the way the game does, with the layout package, which lays out only
 * what changed since the last time: the layout of the last time is kept here and handed to it.
 * The display list is put together once somebody asks for it: what is drawn in outline has no use for it.
 * A TextDraw that is hidden in the editor is left out of the list, and is laid out on a screen of its own: it is where it would be.
 * Each is laid out with the text the editor writes for it, which is what a player sees: without the spaces at its end.
 *
 * @returns The layouter
 */
export function createLayouter(): ILayouter {
  let shown: TNullable<ILaidScreen> = null;
  let alone: ReadonlyMap<string, ILaidScreen> = new Map();

  return {
    layout(textdraws: ReadonlyArray<ITextDraw>, hidden: ReadonlySet<string>, data: IFontData, screen: ISize): IScreenLayout {
      const sent = textdraws.map(toSentTextDraw);

      shown = layoutScreenFrom(shown, hidden.size === 0 ? sent : sent.filter(textdraw => !hidden.has(textdraw.id)), data, screen);
      alone = new Map((hidden.size === 0 ? [] : sent.filter(textdraw => hidden.has(textdraw.id))).map((textdraw) => {
        return [textdraw.id, layoutScreenFrom(alone.get(textdraw.id) ?? null, [textdraw], data, screen)];
      }));

      return join(shown, alone);
    },
  };
}
