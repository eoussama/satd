import { buildChunk, join, toBytes } from "./chunk.builder.ts";



/**
 * @description
 * What a test texture is built from: the fields of its header, its palette and its levels.
 * Whatever is left out is what the font sheets of the game have, but for the size and the pixels.
 */
export interface ITextureInit {

  /**
   * @description
   * The platform the texture is written for
   */
  readonly platform?: number;

  /**
   * @description
   * The filter mode in the low byte, then the two address modes in 4 bits each
   */
  readonly sampling?: number;

  /**
   * @description
   * The bytes of the name field, which a zero byte ends
   */
  readonly name?: ArrayLike<number> | string;

  /**
   * @description
   * The bytes of the mask name field, which a zero byte ends
   */
  readonly maskName?: ArrayLike<number> | string;

  /**
   * @description
   * The raster format
   */
  readonly rasterFormat?: number;

  /**
   * @description
   * The Direct3D format
   */
  readonly d3dFormat?: number;

  /**
   * @description
   * How many pixels wide the texture is
   */
  readonly width?: number;

  /**
   * @description
   * How many pixels tall the texture is
   */
  readonly height?: number;

  /**
   * @description
   * How many bits the header says a pixel takes
   */
  readonly depth?: number;

  /**
   * @description
   * How many levels the header says there are, which is how many are given unless a test says otherwise
   */
  readonly levelCount?: number;

  /**
   * @description
   * The flags in the last byte of the header
   */
  readonly flags?: number;

  /**
   * @description
   * The bytes of the palette, for a texture that has one
   */
  readonly palette?: ArrayLike<number>;

  /**
   * @description
   * The bytes of each level, which are written after their length
   */
  readonly levels?: ReadonlyArray<ArrayLike<number>>;

  /**
   * @description
   * What follows the levels in the struct, which the game takes for chunks as it looks for the next texture
   */
  readonly tail?: ArrayLike<number>;
}

/**
 * @description
 * Write a name as the 32 bytes the header of a texture keeps for it, filled with zero bytes
 *
 * @param name - The name, or the bytes of its field
 * @returns The 32 bytes of the field
 */
function toNameField(name: ArrayLike<number> | string): Array<number> {
  const bytes = typeof name === "string" ? Array.from(name, letter => letter.charCodeAt(0)) : Array.from(name);

  return Array.from({ length: 32 }, (_, index) => bytes[index] ?? 0);
}

/**
 * @description
 * Build what the struct of a texture holds: its header of 88 bytes, its palette, its levels, and whatever a test adds
 *
 * @param init - Whatever differs from a font sheet of the game
 * @returns The bytes of the struct, without the header of its chunk
 */
export function buildTextureStruct(init: ITextureInit = {}): Uint8Array<ArrayBuffer> {
  const levels = init.levels ?? [];

  return join(
    toBytes(init.platform ?? 9, 4),
    toBytes(init.sampling ?? 0x1101, 4),
    toNameField(init.name ?? "texture"),
    toNameField(init.maskName ?? ""),
    toBytes(init.rasterFormat ?? 0x0300, 4),
    toBytes(init.d3dFormat ?? 0x33545844, 4),
    toBytes(init.width ?? 4, 2),
    toBytes(init.height ?? 4, 2),
    [init.depth ?? 16, init.levelCount ?? levels.length, 4, init.flags ?? 0x09],
    init.palette ?? [],
    ...levels.map(level => join(toBytes(level.length, 4), level)),
    init.tail ?? [],
  );
}

/**
 * @description
 * Build the chunk of a texture: a struct, then an empty extension, as the game's files have them
 *
 * @param init - Whatever differs from a font sheet of the game
 * @returns The bytes of the chunk
 */
export function buildTexture(init: ITextureInit = {}): Uint8Array<ArrayBuffer> {
  return buildChunk(0x15, join(buildChunk(0x01, buildTextureStruct(init)), buildChunk(0x03)));
}

/**
 * @description
 * Build a texture dictionary: a struct that counts its textures, the textures, then an empty extension,
 * as the game's files have them
 *
 * @param textures - The chunks of its textures
 * @param count - How many textures the struct says there are, which is how many are given when left out
 * @returns The bytes of the file
 */
export function buildDictionary(textures: ReadonlyArray<ArrayLike<number>>, count: number = textures.length): Uint8Array<ArrayBuffer> {
  return buildChunk(0x16, join(buildChunk(0x01, [...toBytes(count, 2), ...toBytes(2, 2)]), ...textures, buildChunk(0x03)));
}
