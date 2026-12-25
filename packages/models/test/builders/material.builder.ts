import { join, toBytes, toField, toFloats, toText } from "./bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct } from "./chunk.builder.ts";



/**
 * @description
 * What a test material is built from. Whatever is left out is what a plain material of the game has:
 * opaque white, no texture, surface values of 1, and an empty extension.
 */
export interface IMaterialInit {

  /**
   * @description
   * The color of the material: red, green, blue and alpha
   */
  readonly color?: readonly [red: number, green: number, blue: number, alpha: number];

  /**
   * @description
   * How much of the ambient light the surface gives back
   */
  readonly ambient?: number;

  /**
   * @description
   * The specular value of the surface
   */
  readonly specular?: number;

  /**
   * @description
   * How much of a directional light the surface gives back
   */
  readonly diffuse?: number;

  /**
   * @description
   * The chunk of the texture of the material
   */
  readonly texture?: ArrayLike<number>;

  /**
   * @description
   * What the struct says about a texture following, which is whether one is given when left out
   */
  readonly textured?: number;

  /**
   * @description
   * The additions of the extension of the material
   */
  readonly additions?: ReadonlyArray<ArrayLike<number>>;
}

/**
 * @description
 * Build a string chunk: the text, ended by a zero byte and filled with zeros to a multiple of 4 bytes
 *
 * @param text - The text of the string
 * @returns The bytes of the chunk
 */
export function buildString(text: string): Uint8Array<ArrayBuffer> {
  return buildChunk(0x02, toField(text, (text.length + 4) & ~3));
}

/**
 * @description
 * Build a texture chunk: a struct that says how to filter and address the texture, the name of the texture,
 * the name of its mask, then an empty extension, as the game's files have them
 *
 * @param name - The name of the texture
 * @param maskName - The name of its mask
 * @returns The bytes of the chunk
 */
export function buildTexture(name: string, maskName: string = ""): Uint8Array<ArrayBuffer> {
  return buildChunk(0x06, join(buildStruct(toBytes(0x00011106, 4)), buildString(name), buildString(maskName), buildExtension()));
}

/**
 * @description
 * Build the 28 bytes of the struct of a material
 *
 * @param init - Whatever differs from a plain material of the game
 * @returns The bytes of the struct, without the header of its chunk
 */
export function buildMaterialStruct(init: IMaterialInit = {}): Uint8Array<ArrayBuffer> {
  return join(
    toBytes(0, 4),
    init.color ?? [255, 255, 255, 255],
    toBytes(0x0B5D0BE4, 4),
    toBytes(init.textured ?? (init.texture === undefined ? 0 : 1), 4),
    toFloats(init.ambient ?? 1, init.specular ?? 1, init.diffuse ?? 1),
  );
}

/**
 * @description
 * Build the chunk of a material: its struct, its texture when it has one, then its extension
 *
 * @param init - Whatever differs from a plain material of the game
 * @returns The bytes of the chunk
 */
export function buildMaterial(init: IMaterialInit = {}): Uint8Array<ArrayBuffer> {
  return buildChunk(0x07, join(buildStruct(buildMaterialStruct(init)), init.texture ?? [], buildExtension(...(init.additions ?? []))));
}

/**
 * @description
 * Build a material list: a struct that counts the materials and holds a number for each, then the chunks of the materials
 *
 * @param materials - The entries of the list: the chunk of a material, or the index of an earlier entry that the entry shares
 * @param count - How many materials the struct says there are, which is how many are given when left out
 * @returns The bytes of the chunk
 */
export function buildMaterialList(materials: ReadonlyArray<ArrayLike<number> | number>, count: number = materials.length): Uint8Array<ArrayBuffer> {
  return buildChunk(0x08, join(
    buildStruct(join(toBytes(count, 4), ...materials.map(material => toBytes(typeof material === "number" ? material : -1, 4)))),
    ...materials.filter(material => typeof material !== "number"),
  ));
}

/**
 * @description
 * Build what one effect of a material holds when it is an environment map:
 * its kind, its strength, whether it uses the alpha of what is behind, and its texture when it has one
 *
 * @param strength - How strong the reflection is
 * @param texture - The chunk of the texture to reflect
 * @param usesFrameBufferAlpha - What the effect says about using the alpha of what is behind
 * @returns The bytes of the effect
 */
export function buildEnvironmentEffect(strength: number, texture: ArrayLike<number> = [], usesFrameBufferAlpha: number = 0): Uint8Array<ArrayBuffer> {
  return join(toBytes(2, 4), toFloats(strength), toBytes(usesFrameBufferAlpha, 4), toBytes(texture.length === 0 ? 0 : 1, 4), texture);
}

/**
 * @description
 * Build the material effects of a material: flags, then two effects.
 * Whatever is left out is what the game's vehicles have: an environment map, then an effect that holds nothing.
 *
 * @param first - The bytes of the first effect
 * @param second - The bytes of the second effect
 * @returns The bytes of the addition
 */
export function buildMaterialEffects(first: ArrayLike<number>, second: ArrayLike<number> = toBytes(0, 4)): Uint8Array<ArrayBuffer> {
  return buildChunk(0x120, join(toBytes(2, 4), first, second));
}

/**
 * @description
 * Build the game's chunk on how an environment map is laid on: five floats, then four bytes the game keeps for itself
 *
 * @param values - The scale along u and v, the slide along u and v, and the shininess
 * @returns The bytes of the addition
 */
export function buildReflection(...values: readonly [scaleU: number, scaleV: number, slideU: number, slideV: number, shininess: number]): Uint8Array<ArrayBuffer> {
  return buildChunk(0x0253F2FC, join(toFloats(...values), toBytes(0, 4)));
}

/**
 * @description
 * Build the game's chunk on a specular highlight: its strength, then the name of its texture in 24 bytes
 *
 * @param strength - How strong the highlight is
 * @param name - The name of the texture, or the bytes of its field
 * @returns The bytes of the addition
 */
export function buildHighlight(strength: number, name: ArrayLike<number> | string): Uint8Array<ArrayBuffer> {
  return buildChunk(0x0253F2F6, join(toFloats(strength), toField(typeof name === "string" ? toText(name) : name, 24)));
}
