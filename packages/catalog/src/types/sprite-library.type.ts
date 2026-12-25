import type { TSpriteSource } from "../enums/index.ts";



/**
 * @description
 * A sprite library a TextDraw can take a texture from
 */
export interface ISpriteLibrary {

  /**
   * @description
   * The name of the library, which is what a sprite writes before its colon
   */
  readonly name: string;

  /**
   * @description
   * Where the client takes it from
   */
  readonly source: TSpriteSource;

  /**
   * @description
   * The names of its textures, each of which is what a sprite writes after its colon
   */
  readonly textures: ReadonlyArray<string>;
}
