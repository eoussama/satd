import type { TNullable, TResult } from "@eoussama/core";
import type { IChunk } from "@satd/assets";

import type { IEnvironmentMap, IHighlight, IMaterial, IReflection, ITextureName } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { EChunkType, MAX_LIBRARY_VERSION, MIN_LIBRARY_VERSION } from "@satd/assets";

import { EModelChunkType, EModelExtensionType, EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";
import { readString } from "./bytes.helper.ts";
import { checkChunkSize, findModelChunk, findStruct, locate, readExtension, readModelChunk } from "./chunk.helper.ts";



/**
 * @description
 * How long the count that starts the struct of a material list is, in bytes, and each value that follows it
 */
const INDEX_SIZE = 4;

/**
 * @description
 * How long the struct of a material is, in bytes: an unused value, a color, another unused value,
 * whether a texture follows, and the three surface values
 */
const MATERIAL_STRUCT_SIZE = 28;

/**
 * @description
 * How many effects the material effects of a material hold, one after the other
 */
const EFFECT_COUNT = 2;

/**
 * @description
 * The kind of an effect that holds nothing
 */
const EFFECT_NONE = 0;

/**
 * @description
 * The kind of an effect that is an environment map
 */
const EFFECT_ENVIRONMENT_MAP = 2;

/**
 * @description
 * How long what an environment map holds before its texture is, in bytes:
 * its strength, whether it uses the alpha of what is behind, and whether a texture follows
 */
const ENVIRONMENT_MAP_SIZE = 12;

/**
 * @description
 * How many bytes of the game's chunk on the lay of an environment map are read: five floats.
 * The four bytes that follow them are a place the game keeps for itself.
 */
const REFLECTION_SIZE = 20;

/**
 * @description
 * How long the strength that starts the game's chunk on a highlight is, in bytes
 */
const HIGHLIGHT_STRENGTH_SIZE = 4;

/**
 * @description
 * How many bytes the game's chunk on a highlight keeps for the name of its texture
 */
const HIGHLIGHT_NAME_SIZE = 24;

/**
 * @description
 * A value read from a run of chunks, and where the reading of the run goes on
 */
interface IRead<T> {

  /**
   * @description
   * What was read
   */
  readonly value: T;

  /**
   * @description
   * Where what was read ends, which is where what follows it starts
   */
  readonly end: number;
}

/**
 * @description
 * What the extension of a material says about it
 */
type TMaterialExtension = Pick<IMaterial, "environmentMap" | "highlight" | "reflection">;

/**
 * @description
 * Read the text of a string chunk. A string of 16-bit characters is read the way the engine reads one:
 * the low byte of each character is kept and the high byte dropped.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the string, of either of the two types
 * @returns The text, which ends at its first zero byte
 */
function readText(bytes: Uint8Array, chunk: IChunk): string {
  if (chunk.type === EModelChunkType.STRING) {
    return readString(bytes, chunk.start, chunk.end);
  }

  const low = bytes.subarray(chunk.start, chunk.end - ((chunk.end - chunk.start) % 2)).filter((_, index) => index % 2 === 0);

  return readString(low, 0, low.length);
}

/**
 * @description
 * Find the next string from a place in a texture chunk and read it, the way the engine does:
 * the chunks of any other type on the way are skipped, and every chunk on the way, the string included,
 * has to be written by a RenderWare the game reads.
 *
 * @param bytes - The bytes of the file
 * @param offset - Where to start looking, which is where a chunk starts
 * @param end - Where the texture chunk ends
 * @param what - What an error calls the text, such as the name of a texture
 * @returns The text and where its chunk ends, or an error if there is no string or a chunk on the way is refused
 */
function readNextString(bytes: Uint8Array, offset: number, end: number, what: string): TResult<ModelFileError, IRead<string>> {
  let position = offset;

  while (position < end) {
    const [error, chunk] = readModelChunk(bytes, position, end);

    if (error !== null) {
      return [error, null];
    }

    if (chunk.version < MIN_LIBRARY_VERSION || chunk.version > MAX_LIBRARY_VERSION) {
      return [new ModelFileError(EModelFileErrorCode.UNSUPPORTED_VERSION, `A chunk on the way to ${what} was written by a RenderWare the game does not read`, position), null];
    }

    if (chunk.type === EModelChunkType.STRING || chunk.type === EModelChunkType.UNICODE_STRING) {
      return [null, { value: readText(bytes, chunk), end: chunk.end }];
    }

    position = chunk.end;
  }

  return [new ModelFileError(EModelFileErrorCode.MISSING_CHUNK, `There is no string that holds ${what}`, offset), null];
}

/**
 * @description
 * Find the next texture chunk from a place in the bytes and read what it names: a texture, and its mask.
 * The chunk does not hold the texture. Its struct says how the engine would filter and address a texture it made
 * itself, which the game never lets it do, so nothing of the struct is kept. Nor is anything of its extension.
 *
 * @param bytes - The bytes of the file
 * @param offset - Where to start looking, which is where a chunk starts
 * @param end - Where to stop looking: the end of the chunk the texture is in
 * @returns The two names and where the texture chunk ends, or an error that says what the chunk lacks
 */
function readTexture(bytes: Uint8Array, offset: number, end: number): TResult<ModelFileError, IRead<ITextureName>> {
  const [chunkError, chunk] = findModelChunk(bytes, offset, end, EModelChunkType.TEXTURE);

  if (chunkError !== null) {
    return [chunkError, null];
  }

  const [structError, struct] = findModelChunk(bytes, chunk.start, chunk.end, EChunkType.STRUCT);

  if (structError !== null) {
    return [structError, null];
  }

  const [nameError, name] = readNextString(bytes, struct.end, chunk.end, "the name of a texture");

  if (nameError !== null) {
    return [nameError, null];
  }

  const [maskError, mask] = readNextString(bytes, name.end, chunk.end, "the name of the mask of a texture");

  if (maskError !== null) {
    return [maskError, null];
  }

  return [null, { value: { name: name.value, maskName: mask.value }, end: chunk.end }];
}

/**
 * @description
 * Read the environment map of a material from the engine's own material effects: flags, then two effects,
 * each a kind followed by what the kind holds. An effect of the kind that holds nothing is passed over.
 * The engine knows other kinds, whose layouts a preview has no use for: a material that has one of them
 * is left without an effect.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds the material effects
 * @returns The first environment map of the effects, null if there is none or if an effect is of another kind,
 * or an error if the bytes end before an effect does
 */
function readEnvironmentMap(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, TNullable<IEnvironmentMap>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const flagsError = checkChunkSize(chunk, INDEX_SIZE, "The flags of the effects of a material");

  if (flagsError !== null) {
    return [flagsError, null];
  }

  let environmentMap: TNullable<IEnvironmentMap> = null;
  let position = chunk.start + INDEX_SIZE;

  for (let index = 0; index < EFFECT_COUNT; index++) {
    const kindError = checkChunkSize({ ...chunk, start: position }, INDEX_SIZE, "The kind of an effect of a material");

    if (kindError !== null) {
      return [kindError, null];
    }

    const kind = view.getUint32(position, true);

    position += INDEX_SIZE;

    if (kind === EFFECT_NONE) {
      continue;
    }

    if (kind !== EFFECT_ENVIRONMENT_MAP) {
      return [null, null];
    }

    const sizeError = checkChunkSize({ ...chunk, start: position }, ENVIRONMENT_MAP_SIZE, "An environment map");

    if (sizeError !== null) {
      return [sizeError, null];
    }

    const hasTexture = view.getUint32(position + 8, true) !== 0;
    const [textureError, texture] = hasTexture ? readTexture(bytes, position + ENVIRONMENT_MAP_SIZE, chunk.end) : [null, null];

    if (textureError !== null) {
      return [textureError, null];
    }

    environmentMap ??= {
      strength: view.getFloat32(position, true),
      usesFrameBufferAlpha: view.getUint32(position + 4, true) !== 0,
      texture: texture?.value ?? null,
    };
    position = texture?.end ?? position + ENVIRONMENT_MAP_SIZE;
  }

  return [null, environmentMap];
}

/**
 * @description
 * Read how the game lays the environment map of a material on: five floats in a chunk of the game's own
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds them
 * @returns The five values, or an error if the chunk is too short to hold them
 */
function readReflection(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, IReflection> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const error = checkChunkSize(chunk, REFLECTION_SIZE, "The lay of an environment map");

  if (error !== null) {
    return [error, null];
  }

  return [null, {
    scaleU: view.getFloat32(chunk.start, true),
    scaleV: view.getFloat32(chunk.start + 4, true),
    slideU: view.getFloat32(chunk.start + 8, true),
    slideV: view.getFloat32(chunk.start + 12, true),
    shininess: view.getFloat32(chunk.start + 16, true),
  }];
}

/**
 * @description
 * Read the specular highlight of a material: its strength, then the name of its texture in 24 bytes,
 * in a chunk of the game's own
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds them
 * @returns The highlight, or an error if the chunk is too short to hold its strength
 */
function readHighlight(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, IHighlight> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const error = checkChunkSize(chunk, HIGHLIGHT_STRENGTH_SIZE, "The strength of a highlight");

  if (error !== null) {
    return [error, null];
  }

  const start = chunk.start + HIGHLIGHT_STRENGTH_SIZE;

  return [null, {
    strength: view.getFloat32(chunk.start, true),
    textureName: readString(bytes, start, Math.min(start + HIGHLIGHT_NAME_SIZE, chunk.end)),
  }];
}

/**
 * @description
 * Read what the additions of the extension of a material say about it: the marks that change how a part is drawn.
 * Any other addition is stepped over, whatever it holds.
 *
 * @param bytes - The bytes of the file
 * @param chunks - The additions of the extension
 * @returns What the extension says, or an error that says what is wrong with one of its additions
 */
function readMaterialExtension(bytes: Uint8Array, chunks: ReadonlyArray<IChunk>): TResult<ModelFileError, TMaterialExtension> {
  let extension: TMaterialExtension = { environmentMap: null, reflection: null, highlight: null };

  for (const chunk of chunks) {
    if (chunk.type === EModelExtensionType.MATERIAL_EFFECTS) {
      const [error, environmentMap] = readEnvironmentMap(bytes, chunk);

      if (error !== null) {
        return [error, null];
      }

      extension = { ...extension, environmentMap };
    }
    else if (chunk.type === EModelExtensionType.REFLECTION) {
      const [error, reflection] = readReflection(bytes, chunk);

      if (error !== null) {
        return [error, null];
      }

      extension = { ...extension, reflection };
    }
    else if (chunk.type === EModelExtensionType.HIGHLIGHT) {
      const [error, highlight] = readHighlight(bytes, chunk);

      if (error !== null) {
        return [error, null];
      }

      extension = { ...extension, highlight };
    }
  }

  return [null, extension];
}

/**
 * @description
 * Read a material: its struct, the texture chunk that follows when the struct says one does, then its extension.
 * Like the engine, it reads a struct that is shorter than 28 bytes as if zeros followed it.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the material
 * @returns The material, or an error that says what is wrong with it and where
 */
function readMaterial(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, IMaterial> {
  const [structError, struct] = findModelChunk(bytes, chunk.start, chunk.end, EChunkType.STRUCT);

  if (structError !== null) {
    return [structError, null];
  }

  const fields = new Uint8Array(MATERIAL_STRUCT_SIZE);

  fields.set(bytes.subarray(struct.start, Math.min(struct.end, struct.start + MATERIAL_STRUCT_SIZE)));

  const view = new DataView(fields.buffer);
  const [textureError, texture] = view.getInt32(12, true) === 0 ? [null, null] : readTexture(bytes, struct.end, chunk.end);

  if (textureError !== null) {
    return [textureError, null];
  }

  const [extensionError, extension] = readExtension(bytes, texture?.end ?? struct.end, chunk.end);

  if (extensionError !== null) {
    return [extensionError, null];
  }

  const [additionError, additions] = readMaterialExtension(bytes, extension.chunks);

  if (additionError !== null) {
    return [additionError, null];
  }

  return [null, {
    color: { red: view.getUint8(4), green: view.getUint8(5), blue: view.getUint8(6), alpha: view.getUint8(7) },
    ambient: view.getFloat32(16, true),
    specular: view.getFloat32(20, true),
    diffuse: view.getFloat32(24, true),
    texture: texture?.value ?? null,
    ...additions,
  }];
}

/**
 * @description
 * Read the materials of a geometry from its material list: a count, then one number for each material of the list,
 * then the chunks of the materials. A negative number stands for a material whose chunk follows,
 * and any other for an earlier entry of the list, which the entry shares.
 * An entry that names itself or a later one is refused, since the engine has nothing to share there yet.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the material list
 * @returns The materials in the order of the list, a shared one in each of its places, or an error that says what is wrong and where
 */
export function readMaterials(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, ReadonlyArray<IMaterial>> {
  const [structError, struct] = findStruct(bytes, chunk, INDEX_SIZE, "the material list");

  if (structError !== null) {
    return [structError, null];
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getInt32(struct.start, true);

  if (count < 0) {
    return [new ModelFileError(EModelFileErrorCode.INVALID_COUNT, `The material list says it holds ${count} materials`, struct.start), null];
  }

  const sizeError = checkChunkSize(struct, INDEX_SIZE + count * INDEX_SIZE, `A list of ${count} materials`);

  if (sizeError !== null) {
    return [sizeError, null];
  }

  const materials: Array<IMaterial> = [];
  let position = struct.end;

  for (let index = 0; index < count; index++) {
    const offset = struct.start + INDEX_SIZE + index * INDEX_SIZE;
    const entry = view.getInt32(offset, true);

    if (entry >= 0) {
      const shared = materials[entry];

      if (isNil(shared)) {
        return [locate(new ModelFileError(EModelFileErrorCode.INVALID_INDEX, `The material shares entry ${entry} of its list, which does not come before it`, offset), `material ${index}`), null];
      }

      materials.push(shared);

      continue;
    }

    const [chunkError, materialChunk] = findModelChunk(bytes, position, chunk.end, EModelChunkType.MATERIAL);

    if (chunkError !== null) {
      return [locate(chunkError, `material ${index}`), null];
    }

    const [materialError, material] = readMaterial(bytes, materialChunk);

    if (materialError !== null) {
      return [locate(materialError, `material ${index}`), null];
    }

    materials.push(material);
    position = materialChunk.end;
  }

  return [null, materials];
}
