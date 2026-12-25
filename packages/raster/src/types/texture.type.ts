import type { TNullable } from "@eoussama/core";
import type { TFontSheet } from "@satd/fonts";
import type { TButton } from "@satd/layout";



/**
 * @description
 * A font sheet as a paint reads it: how opaque each of its texels is.
 * A sheet can have any size. The game places a glyph on it as a fraction of its width and its height.
 */
export interface ISheet {

  /**
   * @description
   * How many texels wide the sheet is
   */
  readonly width: number;

  /**
   * @description
   * How many texels tall the sheet is
   */
  readonly height: number;

  /**
   * @description
   * The alpha of its texels row by row from the top left, 1 byte each
   */
  readonly alpha: Uint8Array;

  /**
   * @description
   * Its texels as red, green, blue and alpha, 4 bytes each, when any of them is not white.
   * A glyph then takes the color of its texels times the color of the text, and their alpha is read here.
   * It is null for a sheet that is white throughout, as the game's own are.
   */
  readonly pixels: TNullable<Uint8Array>;
}

/**
 * @description
 * A picture the game stretches over a rectangle: the texture of a sprite, the render of a model preview,
 * or the picture of a button
 */
export interface IPicture {

  /**
   * @description
   * How many texels wide the picture is
   */
  readonly width: number;

  /**
   * @description
   * How many texels tall the picture is
   */
  readonly height: number;

  /**
   * @description
   * Its texels row by row from the top left, 4 bytes each: red, green, blue and alpha.
   * The color is plain, not multiplied by the alpha.
   */
  readonly pixels: Uint8Array;
}

/**
 * @description
 * The texture of a sprite: its picture, and whether the game takes it to have alpha
 */
export interface ISpritePicture extends IPicture {

  /**
   * @description
   * Whether the game flags the texture as having alpha. It does so as it loads the texture:
   * from the flag in the header of a compressed texture, and from the pixel format of any other.
   * A flagged texture is always blended over what lies behind it. One that is not flagged is blended
   * only while the game blends by the alpha of a color, and is painted solid otherwise,
   * whatever alpha its texels and its tint have.
   * See "Blending of a sprite that follows a box" in docs/rendering/sampling.md.
   */
  readonly hasAlpha: boolean;
}

/**
 * @description
 * The textures a paint reads, each under the name the commands of a display list use for it.
 * They come from the player's own game files. One that is not there is no error:
 * what needs it is skipped, and reported.
 */
export interface ITextures {

  /**
   * @description
   * The font sheets, by the name each has in models/fonts.txd
   */
  readonly sheets: ReadonlyMap<TFontSheet, ISheet>;

  /**
   * @description
   * The textures of sprites, each under the key of the name a sprite gives it: its library, a colon and its texture.
   * The game looks a library and a texture up without regard to case, which is left to whoever hands them in.
   */
  readonly sprites: ReadonlyMap<string, ISpritePicture>;

  /**
   * @description
   * The renders of model previews, each under the id of the TextDraw it is rendered for.
   * The client renders a model once into a texture of 256 by 256 that it clears to the background color
   * of the TextDraw, alpha included. Rendering it is not done here.
   */
  readonly previews: ReadonlyMap<string, IPicture>;

  /**
   * @description
   * The pictures of the buttons the game has one of: up, down, left and right.
   * They are the textures of those four names in models\pcbtns.txd.
   */
  readonly buttons: ReadonlyMap<TButton, IPicture>;
}
