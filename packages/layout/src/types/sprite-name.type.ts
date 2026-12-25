import type { ISpriteText } from "@satd/model";

import type { TSpriteSource } from "../enums/index.ts";



/**
 * @description
 * The texture a sprite names, as the client takes its text apart, and where the client looks for it
 */
export interface ISpriteName extends ISpriteText {

  /**
   * @description
   * Where the client takes the dictionary from
   */
  readonly source: TSpriteSource;
}
