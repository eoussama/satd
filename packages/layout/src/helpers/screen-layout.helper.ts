import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { IDisplayList, IFontBuffer, ILaidTextDraw, IPreviewCommand, IScreen, IScreenLayout, TKeyNames, TLayout } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { isTextFont, MAX_TEXTURES } from "@satd/model";

import { DEFAULT_KEY_NAMES, EMPTY_FONT_BUFFER } from "../consts/index.ts";
import { ECommandKind, ELayoutKind } from "../enums/index.ts";
import { paintTextDraws } from "./flush.helper.ts";
import { layoutTextDrawFrom } from "./laid.helper.ts";
import { toDrawOrder } from "./order.helper.ts";
import { findSlotless } from "./slot.helper.ts";



/**
 * @description
 * Find the sprites and the model previews of a screen the client has no texture slot left for,
 * which are only looked for when there are more of them than there are slots
 *
 * @param ordered - The TextDraws, in the order the game draws them
 * @returns The ones that are left without a slot
 */
function readSlotless(ordered: ReadonlyArray<ITextDraw>): ReadonlySet<ITextDraw> {
  let pictures = 0;

  for (const textdraw of ordered) {
    pictures += isTextFont(textdraw.font) ? 0 : 1;
  }

  return new Set(pictures > MAX_TEXTURES ? findSlotless(ordered) : []);
}

/**
 * @description
 * Put the layout of a screen together, with a display list that is made once somebody reads it.
 *
 * @param layout - The layout, but for its display list
 * @returns The layout
 */
function toScreenLayout(layout: Omit<IScreenLayout, "list">): IScreenLayout {
  let list: TNullable<IDisplayList> = null;

  return {
    ...layout,
    get list(): IDisplayList {
      list ??= paintTextDraws(layout.textdraws);

      return list;
    },
  };
}

/**
 * @description
 * Lay the TextDraws of a screen out from the layout of the screen as it was, one after the other as the game draws them:
 * each finds the font buffer the ones before it left, and holds a texture slot if they left one.
 * What comes out is what comes out with nothing to go by, to the last digit, but only what changed is worked out:
 *
 * - A TextDraw that is the same one as the last time stays as it was laid out, unless it finds another font buffer.
 * - One that was only moved is carried over to where it is, as layoutTextDrawFrom does it.
 * - What the game paints for a TextDraw that did not change is made of the same runs, which getRuns tells of its display list.
 *
 * So the cost of an edit is that of what was edited, whatever else is on the screen. A TextDraw is known again by its id.
 * Every TextDraw given is taken to be shown.
 *
 * @param last - The layout of the screen as it was, or null when there is none
 * @param textdraws - The TextDraws that are shown, in the order a script creates them
 * @param data - The widths of the glyphs, as a fonts.dat gives them
 * @param screen - The screen the TextDraws are drawn on
 * @param keyNames - The name of the key to show for each action a key token can name
 * @returns The layout of the screen as it is
 */
export function layoutScreenFrom(last: TNullable<IScreenLayout>, textdraws: ReadonlyArray<ITextDraw>, data: IFontData, screen: IScreen, keyNames: TKeyNames = DEFAULT_KEY_NAMES): IScreenLayout {
  const ordered = toDrawOrder(textdraws);
  const slotless = readSlotless(ordered);
  const layouts = new Map<string, TNullable<TLayout>>();
  const previews: Array<IPreviewCommand> = [];
  // The layout before this one is let go of at the end. What makes the display list later keeps all that is within its reach here, once a build writes
  // toScreenLayout into this very function: each layout would keep the one it was made from, and that one the one before, for as long as the page is open.
  let before = last;
  let known: TNullable<ReadonlyMap<string, ILaidTextDraw>> = null;
  let buffer: IFontBuffer = EMPTY_FONT_BUFFER;
  let slots = 0;

  // An edit rarely changes the order, so a TextDraw is looked for at its place first.
  const findLast = (id: string, index: number): TNullable<ILaidTextDraw> => {
    const same = before?.textdraws[index];

    if (isNil(before) || same?.textdraw.id === id) {
      return same ?? null;
    }

    known ??= new Map(before.textdraws.map(laid => [laid.textdraw.id, laid]));

    return known.get(id) ?? null;
  };

  const laid = ordered.map((textdraw, index): ILaidTextDraw => {
    const own = layoutTextDrawFrom(findLast(textdraw.id, index), textdraw, data, screen, keyNames, buffer, !slotless.has(textdraw));

    layouts.set(textdraw.id, own.layout);

    if (own.layout?.kind === ELayoutKind.TEXT) {
      ({ buffer } = own.layout);
    }
    else if (isDefined(own.layout)) {
      slots++;
    }

    if (own.immediate?.kind === ECommandKind.PREVIEW) {
      previews.push(own.immediate);
    }

    return own;
  });

  before = null;
  known = null;

  return toScreenLayout({ data, screen, textdraws: laid, layouts, previews, slots });
}
