import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What the sprite picker lists as one: a sprite library, or many of them that are of use for one kind of picture
 */
export interface ISpriteShelf {

  /**
   * @description
   * What tells the shelf from the others
   */
  readonly id: string;

  /**
   * @description
   * What the shelf is called
   */
  readonly title: string;

  /**
   * @description
   * The libraries of the shelf, each as a sprite writes it before its colon
   */
  readonly libraries: ReadonlyArray<string>;

  /**
   * @description
   * The texts, in small letters, of the only textures that are shown, or null when a library shows all it holds
   */
  readonly only: TNullable<ReadonlySet<string>>;
}
