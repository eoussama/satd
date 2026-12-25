import type { TNullable, TResult } from "@eoussama/core";

import type { TD3dFormat, TTextureFormat } from "../enums/index.ts";
import type { IChunk, ITexture, ITextureDictionary } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import {
  CHUNK_HEADER_SIZE,
  CUBE_MAP_FACES,
  MAX_TEXTURE_SIZE,
  PALETTE_8_SIZE,
  PIXEL_FORMAT_MASK,
  RASTER_FORMAT_MASK,
  TEXTURE_HEADER_SIZE,
  TEXTURE_NAME_SIZE,
  TEXTURE_PLATFORM,
} from "../consts/index.ts";
import { EAssetErrorCode, EChunkType, ED3dFormat, EPixelFormat, ERasterFlag, ETextureFlag, ETextureFormat } from "../enums/index.ts";
import { AssetError } from "../errors/index.ts";
import { findChunk } from "./chunk.helper.ts";



/**
 * @description
 * How long the struct of a dictionary is, in bytes: how many textures it holds, then a device id, 2 bytes each
 */
const DICTIONARY_STRUCT_SIZE = 4;

/**
 * @description
 * The layout each compressed Direct3D format stands for
 */
const COMPRESSED_FORMATS: Readonly<Record<number, TTextureFormat>> = {
  [ED3dFormat.DXT1]: ETextureFormat.DXT1,
  [ED3dFormat.DXT2]: ETextureFormat.DXT2,
  [ED3dFormat.DXT3]: ETextureFormat.DXT3,
  [ED3dFormat.DXT4]: ETextureFormat.DXT4,
  [ED3dFormat.DXT5]: ETextureFormat.DXT5,
};

/**
 * @description
 * The layout each pixel format stands for when a texture is not compressed,
 * and the Direct3D format the game gives such a texture, which the header has to name too
 */
const PIXEL_FORMATS: Readonly<Record<number, readonly [format: TTextureFormat, d3dFormat: TD3dFormat]>> = {
  [EPixelFormat.RGBA_1555]: [ETextureFormat.RGBA_1555, ED3dFormat.A1R5G5B5],
  [EPixelFormat.RGB_565]: [ETextureFormat.RGB_565, ED3dFormat.R5G6B5],
  [EPixelFormat.RGBA_4444]: [ETextureFormat.RGBA_4444, ED3dFormat.A4R4G4B4],
  [EPixelFormat.LUMINANCE_8]: [ETextureFormat.LUMINANCE_8, ED3dFormat.L8],
  [EPixelFormat.RGBA_8888]: [ETextureFormat.RGBA_8888, ED3dFormat.A8R8G8B8],
  [EPixelFormat.RGB_888]: [ETextureFormat.RGB_888, ED3dFormat.X8R8G8B8],
  [EPixelFormat.RGB_555]: [ETextureFormat.RGB_555, ED3dFormat.X1R5G5B5],
};

/**
 * @description
 * The pixel formats the colors of an 8-bit palette can be in.
 * The game refuses a paletted texture whose raster format names any other.
 */
const PALETTE_PIXEL_FORMATS: ReadonlyArray<number> = [EPixelFormat.RGB_888, EPixelFormat.RGBA_8888];

/**
 * @description
 * The two flags a raster format has to have for the game to let the graphics card make the levels of a texture
 */
const CARD_LEVELS = ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP;

/**
 * @description
 * The Direct3D formats a texture cannot name when its raster format names no pixel format.
 * The game makes such a texture from its Direct3D format alone, and gives it the raster format that goes with that,
 * which is then not the one of the header. That goes for the formats of colors, of a palette and of DXT,
 * and for the nine of a depth buffer, which come last here. The 0 is no format, and no graphics card has it.
 */
const PAIRED_D3D_FORMATS: ReadonlyArray<number> = [0, ...Object.values(ED3dFormat), 70, 71, 73, 75, 77, 79, 80, 82, 83];

/**
 * @description
 * Write a format of a header the way a message names it, as a hexadecimal number
 *
 * @param format - The raster format or the Direct3D format
 * @returns The number after 0x, in upper case
 */
function toHex(format: number): string {
  return `0x${format.toString(16).toUpperCase()}`;
}

/**
 * @description
 * Tell why the game refuses a texture for what its header says of its format, if it does.
 * The game makes a raster of the raster format before it reads anything else, whether the texture is flagged as
 * compressed or not. It makes none of a 4-bit palette, of an 8-bit palette whose colors are not 888 or 8888,
 * or of a pixel format that is none of the seven that hold colors. It keeps 8 bits of the format and compares
 * what it kept with the header, so a format with any other bit set is refused as well.
 * A plain texture, neither compressed nor a cube map, whose raster format is nothing but its flags for levels is
 * the one it makes otherwise: from the Direct3D format alone. It takes one that RenderWare has no raster format for,
 * such as 51, a gray level with alpha, when the graphics card has that format.
 * A texture flagged as one whose levels the graphics card makes is refused when the game does not have the card
 * make them: it does only for a raster format that has both of its flags for levels, and never for a texture
 * it makes with a palette.
 * Any other texture that is not flagged as compressed has to name the Direct3D format that goes with its raster format,
 * and cannot be a cube map: the game checks the format of a cube map it did not make from a compressed one
 * against one it never set.
 * See "Raster format", "Direct3D format" and "Mip levels" in docs/assets.md.
 *
 * @param rasterFormat - The raster format of the texture
 * @param d3dFormat - The Direct3D format of the texture
 * @param flags - The flags in the last byte of the header
 * @returns What is wrong with the header, as a message tells it after the texture, or null if the game takes it
 */
function findRefusal(rasterFormat: number, d3dFormat: number, flags: number): TNullable<string> {
  const pixelFormat = rasterFormat & PIXEL_FORMAT_MASK;
  const layout = PIXEL_FORMATS[pixelFormat];
  const isPaletted = (rasterFormat & ERasterFlag.PALETTE_8) !== 0;
  const isCompressed = (flags & ETextureFlag.COMPRESSED) !== 0;
  const isCubeMap = (flags & ETextureFlag.CUBE_MAP) !== 0;
  const isStray = (rasterFormat & ~RASTER_FORMAT_MASK) !== 0;
  const isBare = !isCompressed && !isCubeMap && (rasterFormat & ~CARD_LEVELS) === 0;

  if (isBare && PAIRED_D3D_FORMATS.includes(d3dFormat)) {
    return `has the raster format ${toHex(rasterFormat)}, which names no pixel format, and the game makes no such texture of the Direct3D format ${toHex(d3dFormat)}`;
  }

  if (!isBare && (isStray || isNil(layout) || (rasterFormat & ERasterFlag.PALETTE_4) !== 0 || (isPaletted && !PALETTE_PIXEL_FORMATS.includes(pixelFormat)))) {
    return `has the raster format ${toHex(rasterFormat)}, which the game makes no texture of`;
  }

  if ((flags & ETextureFlag.AUTO_MIPMAP) !== 0 && ((rasterFormat & CARD_LEVELS) !== CARD_LEVELS || (isPaletted && !isCompressed))) {
    return `is flagged as a texture whose levels the graphics card makes, and the game has no card make the levels of one with the raster format ${toHex(rasterFormat)}`;
  }

  if (isCompressed || isNil(layout)) {
    return null;
  }

  if (isCubeMap) {
    return "is a cube map that is not flagged as compressed, which the game refuses";
  }

  const expected = isPaletted ? ED3dFormat.P8 : layout[1];

  return d3dFormat === expected
    ? null
    : `is not flagged as compressed, and its Direct3D format is ${toHex(d3dFormat)} where its raster format, ${toHex(rasterFormat)}, goes with ${toHex(expected)}`;
}

/**
 * @description
 * Work out the layout the levels of a texture the game takes are in, the way the game does.
 * A texture flagged as compressed is in the layout its Direct3D format names. The game hands its data to the
 * graphics card under that format without looking at it, so one that is none of the five DXT formats has no layout here.
 * Any other texture is in the layout of its raster format, and has none here when that names no pixel format:
 * the card is handed its data under its Direct3D format too.
 *
 * @param rasterFormat - The raster format of the texture, which is one the game makes a texture of
 * @param d3dFormat - The Direct3D format of the texture
 * @param isCompressed - Whether the texture is flagged as compressed
 * @returns The layout, or null for a texture in a Direct3D format that is not read here, which only the graphics card knows
 */
function resolveFormat(rasterFormat: number, d3dFormat: number, isCompressed: boolean): TNullable<TTextureFormat> {
  if (isCompressed) {
    return COMPRESSED_FORMATS[d3dFormat] ?? null;
  }

  return (rasterFormat & ERasterFlag.PALETTE_8) !== 0
    ? ETextureFormat.PALETTE_8
    : PIXEL_FORMATS[rasterFormat & PIXEL_FORMAT_MASK]?.[0] ?? null;
}

/**
 * @description
 * A texture as it is read, where the game stops reading its chunk, which is right behind the last level it reads,
 * and how many bytes of its struct lie behind that place. The game looks for the next texture from there,
 * and not from the end of the chunk.
 */
type TReadTexture = readonly [texture: ITexture, stop: number, unread: number];

/**
 * @description
 * Read a name from the header of a texture.
 * A name is the bytes up to the first zero byte, each taken as one character.
 * What follows that byte is not always zero, and is not part of the name.
 * Like the game, it cuts a name that fills its field without a zero byte before the last byte of the field.
 *
 * @param view - The bytes of the file
 * @param offset - Where the name starts
 * @returns The name
 */
function readName(view: DataView, offset: number): string {
  const codes: Array<number> = [];

  for (let index = 0; index < TEXTURE_NAME_SIZE - 1; index++) {
    const code = view.getUint8(offset + index);

    if (code === 0) {
      break;
    }

    codes.push(code);
  }

  return String.fromCharCode(...codes);
}

/**
 * @description
 * Tell how long a side of a level is: half the one before it for each level down, and no less than 1
 *
 * @param side - The side at full size, in pixels
 * @param level - How many levels down the level is, 0 for full size
 * @returns The side of the level, in pixels
 */
function getLevelSide(side: number, level: number): number {
  return Math.max(Math.floor(side / 2 ** level), 1);
}

/**
 * @description
 * Read the data of the levels of a texture: for each level, its length in 4 bytes, then its data
 *
 * @param bytes - The bytes of the file
 * @param offset - Where the first level starts
 * @param end - Where the struct of the texture ends
 * @param count - How many levels to read
 * @param texture - What an error calls the texture
 * @returns The data of each level and where the last one ends, or an error if the bytes end before one of them does
 */
function readLevels(bytes: Uint8Array, offset: number, end: number, count: number, texture: string): TResult<AssetError, readonly [levels: Array<Uint8Array>, stop: number]> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const levels: Array<Uint8Array> = [];
  let position = offset;

  for (let level = 0; level < count; level++) {
    const start = position + 4;

    if (start > end) {
      return [new AssetError(EAssetErrorCode.TRUNCATED, `The length of level ${level} of ${texture} takes 4 bytes, and ${end - position} are left`, position), null];
    }

    const length = view.getUint32(position, true);

    if (length > end - start) {
      return [new AssetError(EAssetErrorCode.OVERRUN, `Level ${level} of ${texture} says it is ${length} bytes long, and ${end - start} are left`, position), null];
    }

    levels.push(bytes.subarray(start, start + length));
    position = start + length;
  }

  return [null, [levels, position]];
}

/**
 * @description
 * Read a texture: the header in the struct of its chunk, then its palette if it has one, then its levels.
 * Like the game, it refuses a texture that is not written for Direct3D 9, and one whose header names a format
 * the game makes no texture of, before it reads the palette or a level.
 * A texture whose header flags its levels as made by the graphics card holds the first level alone.
 * A texture can hold no level at all: the game takes it, and nothing is written into the texture it makes.
 * A cube map holds the levels of six faces, one face after the other. The game reads them all,
 * and the texture keeps those of the first.
 * Whatever the struct holds behind the levels the game reads is left unread, as the game leaves it.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the texture
 * @param index - Which texture of the dictionary it is, from 0
 * @returns The texture and where the reading of it stops, or an error that says what is wrong with it and where
 */
function readTexture(bytes: Uint8Array, chunk: IChunk, index: number): TResult<AssetError, TReadTexture> {
  const [error, struct] = findChunk(bytes, chunk.start, chunk.end, EChunkType.STRUCT);

  if (error !== null) {
    return [error, null];
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const { start, end } = struct;

  if (end - start < TEXTURE_HEADER_SIZE) {
    return [new AssetError(EAssetErrorCode.TRUNCATED, `The header of texture ${index} takes ${TEXTURE_HEADER_SIZE} bytes, and ${end - start} are there`, start), null];
  }

  const platform = view.getUint32(start, true);

  if (platform !== TEXTURE_PLATFORM) {
    return [new AssetError(EAssetErrorCode.UNSUPPORTED_PLATFORM, `Texture ${index} is written for platform ${platform}, and the game reads only platform ${TEXTURE_PLATFORM}, Direct3D 9`, start), null];
  }

  const sampling = view.getUint32(start + 4, true);
  const name = readName(view, start + 8);
  const rasterFormat = view.getUint32(start + 72, true);
  const d3dFormat = view.getUint32(start + 76, true);
  const width = view.getUint16(start + 80, true);
  const height = view.getUint16(start + 82, true);
  const flags = view.getUint8(start + 87);
  const texture = `texture ${index} ("${name}")`;

  if (width === 0 || height === 0 || width > MAX_TEXTURE_SIZE || height > MAX_TEXTURE_SIZE) {
    return [new AssetError(EAssetErrorCode.INVALID_SIZE, `The size of ${texture} is ${width} by ${height}, and each side of a texture is from 1 to ${MAX_TEXTURE_SIZE}`, start + 80), null];
  }

  const refusal = findRefusal(rasterFormat, d3dFormat, flags);

  if (!isNil(refusal)) {
    return [new AssetError(EAssetErrorCode.UNSUPPORTED_FORMAT, `Texture ${index} ("${name}") ${refusal}`, start + 72), null];
  }

  const paletteStart = start + TEXTURE_HEADER_SIZE;
  const paletteEnd = paletteStart + ((rasterFormat & ERasterFlag.PALETTE_8) !== 0 ? PALETTE_8_SIZE : 0);

  if (paletteEnd > end) {
    return [new AssetError(EAssetErrorCode.TRUNCATED, `The palette of ${texture} takes ${paletteEnd - paletteStart} bytes, and ${end - paletteStart} are left`, paletteStart), null];
  }

  const count = (flags & ETextureFlag.AUTO_MIPMAP) !== 0 ? 1 : view.getUint8(start + 85);
  const faces = (flags & ETextureFlag.CUBE_MAP) !== 0 ? CUBE_MAP_FACES : 1;
  const [levelsError, read] = readLevels(bytes, paletteEnd, end, count * faces, texture);

  if (levelsError !== null) {
    return [levelsError, null];
  }

  const isCompressed = (flags & ETextureFlag.COMPRESSED) !== 0;
  const [levels, stop] = read;

  return [null, [{
    name,
    maskName: readName(view, start + 8 + TEXTURE_NAME_SIZE),
    filterMode: sampling & 0xFF,
    addressU: (sampling >>> 8) & 0xF,
    addressV: (sampling >>> 12) & 0xF,
    rasterFormat,
    d3dFormat,
    width,
    height,
    depth: view.getUint8(start + 84),
    hasAlpha: (flags & ETextureFlag.ALPHA) !== 0,
    isCompressed,
    format: resolveFormat(rasterFormat, d3dFormat, isCompressed),
    palette: paletteEnd > paletteStart ? bytes.subarray(paletteStart, paletteEnd) : null,
    levels: levels.slice(0, count).map((data, level) => ({ width: getLevelSide(width, level), height: getLevelSide(height, level), data })),
  }, stop, end - stop]];
}

/**
 * @description
 * Read a texture dictionary from the bytes of a TXD file, as San Andreas for PC writes and reads them.
 * The chunks are walked by their sizes, and any the format does not ask for is skipped.
 * Like the game, it reads as many textures as the dictionary says it holds, and refuses the whole file
 * when one of them cannot be read: one that is cut short, one written for another platform, and one whose header
 * names a format the game makes no texture of. What follows the dictionary in the file is ignored.
 * Like the game too, it looks for each texture from where the reading of the one before it stopped, which is
 * behind the last level the game reads of that one. In a file of the game that is where the extension of the texture
 * starts, and the search steps over it. Where a struct holds more than the game reads, such as the level of
 * a texture whose header counts none, the game takes those bytes for chunks: it mostly comes to no texture
 * it can read, and gives the dictionary up. After the last texture it looks for nothing, so there such bytes cost nothing.
 * Two kinds of texture only the graphics card can tell of: one flagged as compressed in a Direct3D format that is
 * not DXT, and one that is not and whose raster format names no pixel format. The game reads either when the card has
 * its Direct3D format. It is kept here, with no layout, and cannot be decoded.
 * No pixel is decoded: each texture keeps its levels as the file stores them, as views on the bytes it is given.
 *
 * @param bytes - The bytes of the file
 * @returns The dictionary, or an error that says what is wrong with the file and where
 */
export function parseTextureDictionary(bytes: Uint8Array): TResult<AssetError, ITextureDictionary> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const type = bytes.length < CHUNK_HEADER_SIZE ? null : view.getUint32(0, true);

  if (type !== EChunkType.TEXTURE_DICTIONARY) {
    const found = type === null ? `is ${bytes.length} bytes long, too short to hold one` : `starts with a chunk of type 0x${type.toString(16)}`;

    return [new AssetError(EAssetErrorCode.NOT_A_DICTIONARY, `The file is not a texture dictionary: it ${found}`, 0), null];
  }

  const [dictionaryError, dictionary] = findChunk(bytes, 0, bytes.length, EChunkType.TEXTURE_DICTIONARY);

  if (dictionaryError !== null) {
    return [dictionaryError, null];
  }

  const [structError, struct] = findChunk(bytes, dictionary.start, dictionary.end, EChunkType.STRUCT);

  if (structError !== null) {
    return [structError, null];
  }

  if (struct.end - struct.start < DICTIONARY_STRUCT_SIZE) {
    return [new AssetError(EAssetErrorCode.TRUNCATED, `The struct of a dictionary takes ${DICTIONARY_STRUCT_SIZE} bytes, and ${struct.end - struct.start} are there`, struct.start), null];
  }

  const count = view.getUint16(struct.start, true);
  const textures: Array<ITexture> = [];
  let offset = struct.end;
  let astray: TNullable<AssetError> = null;

  for (let index = 0; index < count; index++) {
    const [chunkError, chunk] = findChunk(bytes, offset, dictionary.end, EChunkType.TEXTURE_NATIVE);

    if (chunkError !== null) {
      const missing = new AssetError(EAssetErrorCode.MISSING_CHUNK, `The dictionary says it holds ${count} textures, and ${index} are there`, offset);

      return [astray ?? (chunkError.code === EAssetErrorCode.MISSING_CHUNK ? missing : chunkError), null];
    }

    const [textureError, read] = readTexture(bytes, chunk, index);

    if (textureError !== null) {
      return [astray ?? textureError, null];
    }

    const [texture, stop, unread] = read;

    textures.push(texture);
    offset = stop;
    astray = unread === 0
      ? null
      : new AssetError(EAssetErrorCode.MISSING_CHUNK, `Texture ${index} ("${texture.name}") holds ${unread} bytes behind the levels the game reads of it. The game takes them for chunks as it looks for the next texture, and comes to none it can read`, stop);
  }

  return [null, { textures }];
}

/**
 * @description
 * Bring the letters a to z of a name to upper case, and leave everything else as it is.
 * This is how the game compares the names of textures.
 *
 * @param name - The name to bring to upper case
 * @returns The name, with no letter from a to z in lower case
 */
function foldCase(name: string): string {
  return name.replace(/[a-z]+/g, letters => letters.toUpperCase());
}

/**
 * @description
 * Find a texture of a dictionary by its name, the way the game does: without regard to the case of the letters
 * a to z, and taking the last of the textures that have the name, since the game looks from the end of the file.
 *
 * @param dictionary - The dictionary to look in
 * @param name - The name of the texture
 * @returns The texture, or null if the dictionary has none of that name
 */
export function findTexture(dictionary: ITextureDictionary, name: string): TNullable<ITexture> {
  const wanted = foldCase(name);

  return dictionary.textures.findLast(texture => foldCase(texture.name) === wanted) ?? null;
}
