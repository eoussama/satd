import type { TPrettify } from "@eoussama/core";

import type { ITextDraw } from "./textdraw.type.ts";



/**
 * @description
 * A document: what the editor opens and saves, a named list of TextDraws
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
}

/**
 * @description
 * What a document is created from: its name, and its TextDraws if it has any
 */
export type TDocumentInit = TPrettify<
  & Pick<IDocument, "name">
  & Partial<Pick<IDocument, "textdraws">>
>;
