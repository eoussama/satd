/**
 * @description
 * The library id the chunks of San Andreas files hold, which stands for RenderWare 3.6.0.3
 */
const LIBRARY_ID = 0x1803FFFF;

/**
 * @description
 * What a test texture is made of. Whatever is left out is what a small DXT3 texture with alpha has.
 */
export interface ITextureInit {

  /**
   * @description
   * The name of the texture
   */
  readonly name: string;

  /**
   * @description
   * The raster format, which names the pixel format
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
   * The flags in the last byte of the header: 1 for alpha, 8 for compressed
   */
  readonly flags?: number;

  /**
   * @description
   * The bytes of its level at full size
   */
  readonly level?: ArrayLike<number>;

  /**
   * @description
   * The bytes of each smaller level that follows, none when left out
   */
  readonly mips?: ReadonlyArray<ArrayLike<number>>;

  /**
   * @description
   * How many levels its header says it holds, which is as many as it is given when left out.
   * With 0 the texture is one the game reads no level of.
   */
  readonly levelCount?: number;
}

/**
 * @description
 * Put byte sequences one after the other
 *
 * @param parts - The sequences, in order
 * @returns One array that holds them all
 */
function join(...parts: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;

  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }

  return bytes;
}

/**
 * @description
 * Write a number as the bytes of a little-endian integer
 *
 * @param value - The number to write
 * @param size - How many bytes to write it in
 * @returns The bytes, the lowest first
 */
function toBytes(value: number, size: number): Array<number> {
  return Array.from({ length: size }, (_, index) => Math.floor(value / 2 ** (index * 8)) % 256);
}

/**
 * @description
 * Build a chunk of a RenderWare file: its header of 12 bytes, then its content
 *
 * @param type - The type of the chunk
 * @param content - The bytes of its content
 * @returns The bytes of the chunk
 */
function buildChunk(type: number, content: ArrayLike<number> = []): Uint8Array<ArrayBuffer> {
  return join(toBytes(type, 4), toBytes(content.length, 4), toBytes(LIBRARY_ID, 4), content);
}

/**
 * @description
 * Build a DXT3 block whose 16 pixels have one color and one alpha
 *
 * @param alpha - The alpha of the pixels, from 0 to 15, which is 17 times that once decoded
 * @param color - The color of the pixels as a 565 word, white when left out
 * @returns The 16 bytes of the block
 */
export function buildDxt3Block(alpha: number, color: number = 0xFFFF): Array<number> {
  return [...Array.from<number>({ length: 8 }).fill(alpha * 17), ...toBytes(color, 2), 0, 0, 0, 0, 0, 0];
}

/**
 * @description
 * Build a DXT1 block whose 16 pixels have one color and are opaque
 *
 * @param color - The color of the pixels as a 565 word, which is not 0
 * @returns The 8 bytes of the block
 */
export function buildDxt1Block(color: number): Array<number> {
  return [...toBytes(color, 2), 0, 0, 0, 0, 0, 0];
}

/**
 * @description
 * Build the chunk of a texture: a struct that holds its header and its levels, then an empty extension
 *
 * @param init - The name of the texture, and whatever differs from a DXT3 texture of 4 by 4 with alpha
 * @returns The bytes of the chunk
 */
export function buildTexture(init: ITextureInit): Uint8Array<ArrayBuffer> {
  const levels = [init.level ?? buildDxt3Block(15), ...(init.mips ?? [])];
  const name = Array.from({ length: 32 }, (_, index) => init.name.charCodeAt(index) || 0);
  const struct = join(
    toBytes(9, 4),
    toBytes(0x1101, 4),
    name,
    new Uint8Array(32),
    toBytes(init.rasterFormat ?? 0x0300, 4),
    toBytes(init.d3dFormat ?? 0x33545844, 4),
    toBytes(init.width ?? 4, 2),
    toBytes(init.height ?? 4, 2),
    [16, init.levelCount ?? levels.length, 4, init.flags ?? 0x09],
    ...levels.flatMap(level => [toBytes(level.length, 4), level]),
  );

  return buildChunk(0x15, join(buildChunk(0x01, struct), buildChunk(0x03)));
}

/**
 * @description
 * Build a texture dictionary: a struct that counts its textures, the textures, then an empty extension
 *
 * @param textures - The chunks of its textures
 * @returns The bytes of the file
 */
export function buildDictionary(textures: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  return buildChunk(0x16, join(buildChunk(0x01, [...toBytes(textures.length, 2), ...toBytes(2, 2)]), ...textures, buildChunk(0x03)));
}
