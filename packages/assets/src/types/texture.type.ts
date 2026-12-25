import type { TNullable } from "@eoussama/core";

import type { TTextureFormat } from "../enums/index.ts";



/**
 * @description
 * One level of a texture: the texture at full size, or one of the smaller copies made of it
 */
export interface IMipLevel {

  /**
   * @description
   * How many pixels wide the level is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the level is
   */
  readonly height: number;

  /**
   * @description
   * The bytes of the level as the file stores them, not decoded.
   * They are a view on the bytes the dictionary was read from, not a copy.
   */
  readonly data: Uint8Array;
}

/**
 * @description
 * A texture of a dictionary: what its header says, and its pixels as the file stores them
 */
export interface ITexture {

  /**
   * @description
   * What the texture is called.
   * The game finds a texture by its name, without regard to the case of its letters.
   */
  readonly name: string;

  /**
   * @description
   * The name of its mask, which is empty in the game's own files
   */
  readonly maskName: string;

  /**
   * @description
   * How it asks to be sampled, which is one of the filter modes unless a tool wrote something else
   */
  readonly filterMode: number;

  /**
   * @description
   * What it asks to be done beyond its left and right edges,
   * which is one of the address modes unless a tool wrote something else
   */
  readonly addressU: number;

  /**
   * @description
   * What it asks to be done beyond its top and bottom edges,
   * which is one of the address modes unless a tool wrote something else
   */
  readonly addressV: number;

  /**
   * @description
   * Its raster format as the header holds it: a pixel format, and flags above it
   */
  readonly rasterFormat: number;

  /**
   * @description
   * Its Direct3D format as the header holds it
   */
  readonly d3dFormat: number;

  /**
   * @description
   * How many pixels wide it is at full size
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall it is at full size
   */
  readonly height: number;

  /**
   * @description
   * How many bits its header says a pixel takes.
   * The game does not go by it, and a tool can write anything there.
   */
  readonly depth: number;

  /**
   * @description
   * Whether its header flags it as having alpha, which says that it is meant to have transparency
   */
  readonly hasAlpha: boolean;

  /**
   * @description
   * Whether its header flags it as compressed
   */
  readonly isCompressed: boolean;

  /**
   * @description
   * The layout its levels are in, worked out from its header the way the game does.
   * It is null for a texture flagged as compressed whose Direct3D format is not one of DXT1 to DXT5,
   * and for one that is not compressed and whose raster format names no pixel format: the game hands the data of
   * either to the graphics card as it is, so only the card can tell what it holds.
   * A dictionary that is read holds no other texture without a layout, since the game refuses the rest.
   */
  readonly format: TNullable<TTextureFormat>;

  /**
   * @description
   * Its palette as the file stores it, 4 bytes for each color: red, green, blue and alpha.
   * It is null when the texture has none, and like the levels it is a view, not a copy.
   */
  readonly palette: TNullable<Uint8Array>;

  /**
   * @description
   * Its levels, from full size down. Those of a cube map are the levels of its first face.
   * Each is half as wide and half as tall as the one before it, and no smaller than 1 by 1.
   * A file can hold none, and the game takes such a texture: nothing is then written into the texture it makes.
   */
  readonly levels: ReadonlyArray<IMipLevel>;
}
