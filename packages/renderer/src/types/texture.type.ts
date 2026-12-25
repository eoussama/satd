import type { TFontSheet } from "@satd/fonts";
import type { TButton } from "@satd/layout";



/**
 * @description
 * A texture the graphics card holds
 */
export interface ITexture {

  /**
   * @description
   * The texture itself, as the context knows it
   */
  readonly handle: WebGLTexture;

  /**
   * @description
   * How many texels wide it is
   */
  readonly width: number;

  /**
   * @description
   * How many texels tall it is
   */
  readonly height: number;

  /**
   * @description
   * Whether it holds one byte for each texel, the alpha of a font sheet that is white throughout,
   * and not red, green, blue and alpha
   */
  readonly isAlphaMap: boolean;

  /**
   * @description
   * Whether the game flags it as having alpha, which only matters for the texture of a sprite.
   * A sprite whose texture is not flagged is painted solid while the game does not blend by the alpha of a color.
   * See "Blending of a sprite that follows a box" in docs/rendering/sampling.md.
   */
  readonly hasAlpha: boolean;
}

/**
 * @description
 * The textures the graphics card holds, each under the name the commands of a display list use for it.
 * They are the same four kinds a software paint is handed.
 */
export interface ITextureTable {

  /**
   * @description
   * The font sheets, by the name each has in models/fonts.txd
   */
  readonly sheets: Map<TFontSheet, ITexture>;

  /**
   * @description
   * The textures of sprites, each under the key of the name a sprite gives it: its library, a colon and its texture
   */
  readonly sprites: Map<string, ITexture>;

  /**
   * @description
   * The renders of model previews, each under the id of the TextDraw it is rendered for
   */
  readonly previews: Map<string, ITexture>;

  /**
   * @description
   * The pictures of the buttons the game has one of
   */
  readonly buttons: Map<TButton, ITexture>;
}
