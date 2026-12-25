import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";

import type { IPreviewCommand } from "./command.type.ts";
import type { IDisplayList } from "./display-list.type.ts";
import type { ILaidTextDraw } from "./laid-textdraw.type.ts";
import type { TLayout } from "./layout.type.ts";
import type { IScreen } from "./screen.type.ts";



/**
 * @description
 * The TextDraws of a screen as the game lays them out one after the other, and what it paints for them.
 * The layout of the screen as it is after an edit is made from it, and takes over whatever the edit left as it was.
 */
export interface IScreenLayout {

  /**
   * @description
   * The widths of the glyphs it was laid out with
   */
  readonly data: IFontData;

  /**
   * @description
   * The screen it was laid out on
   */
  readonly screen: IScreen;

  /**
   * @description
   * The TextDraws in the order the game draws them, each as it was laid out in its turn: from the font buffer
   * the ones before it left, and with the texture slot they left it
   */
  readonly textdraws: ReadonlyArray<ILaidTextDraw>;

  /**
   * @description
   * Where the game puts each TextDraw, by its id. It is null for one whose text is 800 bytes or more,
   * which the client creates nothing for.
   */
  readonly layouts: ReadonlyMap<string, TNullable<TLayout>>;

  /**
   * @description
   * What the game paints for each model preview that holds a texture slot, in the order it paints them
   */
  readonly previews: ReadonlyArray<IPreviewCommand>;

  /**
   * @description
   * How many texture slots the screen takes: one for each sprite and each model preview that holds one
   */
  readonly slots: number;

  /**
   * @description
   * What the game paints for the screen. It is put together the first time it is read, and kept from then on.
   */
  readonly list: IDisplayList;
}
