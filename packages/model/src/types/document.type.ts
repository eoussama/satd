import type { TPrettify } from "@eoussama/core";

import type { IGroup } from "./group.type.ts";
import type { IPalette } from "./palette.type.ts";
import type { ISetting } from "./setting.type.ts";
import type { ITextDraw } from "./textdraw.type.ts";



/**
 * @description
 * A document: what the editor opens and saves, a named list of TextDraws and the groups some of them are held together in.
 * Its groups keep the rules of group.helper.ts: whatever gives a document other TextDraws or groups goes through there.
 */
export interface IDocument {

  /**
   * @description
   * The version of the format the document is in, which tells how to read an older one
   */
  readonly version: 1;

  /**
   * @description
   * What the document is called
   */
  readonly name: string;

  /**
   * @description
   * Its TextDraws in the order a script creates them,
   * which among the TextDraws of one scope is the order the game draws them in
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * Its groups in the order the first TextDraw of each is made in, a group before the ones in it
   */
  readonly groups: ReadonlyArray<IGroup>;

  /**
   * @description
   * The palettes its colors can follow, in the order they came into it. A color that follows one has the number that comes to,
   * by the rules of palette.helper.ts: whatever changes either goes through there.
   */
  readonly palettes: ReadonlyArray<IPalette>;

  /**
   * @description
   * What each copy can have its own of, in the order it is offered, where the document is that of a prefab. What takes one says so by itself.
   * Everything that takes one has its value, and there is none nothing takes. It is left out where there are none.
   */
  readonly settings?: ReadonlyArray<ISetting>;
}

/**
 * @description
 * What a document is created from: its name, and its TextDraws, their groups, the palettes their colors follow and the settings it has as a prefab, if it has any
 */
export type TDocumentInit = TPrettify<
  & Pick<IDocument, "name">
  & Partial<Pick<IDocument, "groups" | "palettes" | "settings" | "textdraws">>
>;
