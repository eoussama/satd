import type { TFontSheet } from "@satd/fonts";
import type { ISpriteName, TButton } from "@satd/layout";



/**
 * @description
 * What the display list of a screen reads of the game's textures, each thing once, in the order the list first uses it
 */
export interface IScreenNeeds {

  /**
   * @description
   * The font sheets its glyphs are cut from
   */
  readonly sheets: ReadonlyArray<TFontSheet>;

  /**
   * @description
   * The sprite libraries its sprites name, each as a sprite writes it
   */
  readonly libraries: ReadonlyArray<string>;

  /**
   * @description
   * The textures its sprites name, each with its library.
   * Two that are written differently are two, even when the game finds one texture for both.
   */
  readonly sprites: ReadonlyArray<ISpriteName>;

  /**
   * @description
   * The buttons it draws that the game has a picture of. A button it has none of needs no texture.
   */
  readonly buttons: ReadonlyArray<TButton>;
}
