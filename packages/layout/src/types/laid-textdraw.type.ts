import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { TCommand } from "./command.type.ts";
import type { IDrawnTextDraw } from "./display-list.type.ts";
import type { IFontBuffer } from "./font-buffer.type.ts";
import type { TKeyNames } from "./key-names.type.ts";
import type { TLayout } from "./layout.type.ts";
import type { ITextPlace } from "./placed-text.type.ts";
import type { IScreen } from "./screen.type.ts";
import type { ITextPiece } from "./text-piece.type.ts";



/**
 * @description
 * A TextDraw that was laid out, with what that was worked out from: what the next layout of it is made from,
 * once it was moved, edited, or finds another font buffer
 */
export interface ILaidTextDraw {

  /**
   * @description
   * The TextDraw. A TextDraw never changes: one that is edited is another TextDraw under the same id.
   */
  readonly textdraw: ITextDraw;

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
   * The name of the key it shows for each action a key token can name
   */
  readonly keyNames: TKeyNames;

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
   * Where the game puts it, or null if its text is 800 bytes or more, which the client creates nothing for
   */
  readonly layout: TNullable<TLayout>;

  /**
   * @description
   * What the game paints for it at once, in its turn: its box, its sprite or its model preview, or null when it paints nothing then
   */
  readonly immediate: TNullable<TCommand>;

  /**
   * @description
   * What a display list tells of it
   */
  readonly drawn: IDrawnTextDraw;

  /**
   * @description
   * Where its text stands, or null for a TextDraw that is not drawn as text
   */
  readonly place: TNullable<ITextPlace>;

  /**
   * @description
   * The prints of its text by when the game empties its font buffer, or null until they are asked for
   */
  pieces: TNullable<ReadonlyArray<ITextPiece>>;
}
