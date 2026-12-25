import { join, toBytes, toFloats } from "./bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct, LIBRARY_ID } from "./chunk.builder.ts";
import { buildMaterial, buildMaterialList } from "./material.builder.ts";



/**
 * @description
 * What a test geometry is built from. Whatever is left out is what follows from what is given:
 * a format that names what the geometry has, one morph target, one plain material, and an empty extension.
 */
export interface IGeometryInit {

  /**
   * @description
   * The place of each vertex
   */
  readonly positions?: ReadonlyArray<readonly [x: number, y: number, z: number]>;

  /**
   * @description
   * The normal of each vertex
   */
  readonly normals?: ReadonlyArray<readonly [x: number, y: number, z: number]>;

  /**
   * @description
   * The color of each vertex: red, green, blue and alpha
   */
  readonly colors?: ReadonlyArray<readonly [red: number, green: number, blue: number, alpha: number]>;

  /**
   * @description
   * The sets of texture coordinates, each a pair for each vertex
   */
  readonly textureCoordinates?: ReadonlyArray<ReadonlyArray<readonly [u: number, v: number]>>;

  /**
   * @description
   * The triangles of the struct, each as its three vertices in order and its material
   */
  readonly triangles?: ReadonlyArray<readonly [first: number, second: number, third: number, material: number]>;

  /**
   * @description
   * The format the struct holds
   */
  readonly format?: number;

  /**
   * @description
   * How many vertices the struct says there are, which is how many positions are given when left out
   */
  readonly vertexCount?: number;

  /**
   * @description
   * How many triangles the struct says there are, which is how many are given when left out
   */
  readonly triangleCount?: number;

  /**
   * @description
   * How many morph targets the struct says there are
   */
  readonly morphTargetCount?: number;

  /**
   * @description
   * What the morph target says about positions following, which is whether any are given when left out
   */
  readonly hasPositions?: number;

  /**
   * @description
   * What the morph target says about normals following, which is whether any are given when left out
   */
  readonly hasNormals?: number;

  /**
   * @description
   * The library id of the struct. One of a RenderWare older than 3.4.0.1 goes with surface values.
   */
  readonly libraryId?: number;

  /**
   * @description
   * The three surface values a geometry of an older RenderWare keeps after its first 16 bytes
   */
  readonly surfaceValues?: readonly [ambient: number, specular: number, diffuse: number];

  /**
   * @description
   * What follows the first morph target in the struct
   */
  readonly tail?: ArrayLike<number>;

  /**
   * @description
   * The chunk of the material list
   */
  readonly materials?: ArrayLike<number>;

  /**
   * @description
   * The additions of the extension of the geometry
   */
  readonly additions?: ReadonlyArray<ArrayLike<number>>;
}

/**
 * @description
 * Work out the format of a test geometry from what it has: positions, lighting, and a bit for each thing given
 *
 * @param init - What the geometry is built from
 * @returns The format
 */
function toFormat(init: IGeometryInit): number {
  const sets = init.textureCoordinates?.length ?? 0;
  const textured = sets === 0 ? 0 : sets === 1 ? 0x04 : 0x80;

  return 0x22 | textured | (init.colors === undefined ? 0 : 0x08) | (init.normals === undefined ? 0 : 0x10) | (sets << 16);
}

/**
 * @description
 * Build what the struct of a geometry holds: its header, colors, texture coordinates, triangles, then a morph target
 *
 * @param init - What the geometry is built from
 * @returns The bytes of the struct, without the header of its chunk
 */
export function buildGeometryStruct(init: IGeometryInit = {}): Uint8Array<ArrayBuffer> {
  const positions = init.positions ?? [];
  const normals = init.normals ?? [];
  const triangles = init.triangles ?? [];

  return join(
    toBytes(init.format ?? toFormat(init), 4),
    toBytes(init.triangleCount ?? triangles.length, 4),
    toBytes(init.vertexCount ?? positions.length, 4),
    toBytes(init.morphTargetCount ?? 1, 4),
    init.surfaceValues === undefined ? [] : toFloats(...init.surfaceValues),
    (init.colors ?? []).flat(),
    toFloats(...(init.textureCoordinates ?? []).flat(2)),
    triangles.flatMap(([first, second, third, material]) => [second, first, material, third].flatMap(value => toBytes(value, 2))),
    toFloats(0, 0, 0, 1),
    toBytes(init.hasPositions ?? (positions.length === 0 ? 0 : 1), 4),
    toBytes(init.hasNormals ?? (normals.length === 0 ? 0 : 1), 4),
    toFloats(...positions.flat()),
    toFloats(...normals.flat()),
    init.tail ?? [],
  );
}

/**
 * @description
 * Build the chunk of a geometry: its struct, its material list, then its extension
 *
 * @param init - What the geometry is built from
 * @returns The bytes of the chunk
 */
export function buildGeometry(init: IGeometryInit = {}): Uint8Array<ArrayBuffer> {
  return buildChunk(0x0F, join(
    buildStruct(buildGeometryStruct(init), init.libraryId ?? LIBRARY_ID),
    init.materials ?? buildMaterialList([buildMaterial()]),
    buildExtension(...(init.additions ?? [])),
  ));
}

/**
 * @description
 * Build the addition that holds the meshes of a geometry: flags, the number of meshes, the number of all indices,
 * then for each mesh the number of its indices, its material and its indices, 4 bytes each
 *
 * @param flags - The flags: 0 for triangle lists, 1 for triangle strips
 * @param meshes - The meshes, each as its material and its indices
 * @param count - How many meshes the addition says there are, which is how many are given when left out
 * @returns The bytes of the addition
 */
export function buildMeshes(flags: number, meshes: ReadonlyArray<readonly [material: number, indices: ReadonlyArray<number>]>, count: number = meshes.length): Uint8Array<ArrayBuffer> {
  return buildChunk(0x50E, join(
    toBytes(flags, 4),
    toBytes(count, 4),
    toBytes(meshes.reduce((sum, [, indices]) => sum + indices.length, 0), 4),
    ...meshes.map(([material, indices]) => join(toBytes(indices.length, 4), toBytes(material, 4), indices.flatMap(index => toBytes(index, 4)))),
  ));
}

/**
 * @description
 * Build the addition of the game that holds the vertex colors of a geometry for the night:
 * a number that is not 0, then a color for each vertex
 *
 * @param colors - The color of each vertex: red, green, blue and alpha
 * @returns The bytes of the addition
 */
export function buildNightColors(colors: ReadonlyArray<readonly [number, number, number, number]>): Uint8Array<ArrayBuffer> {
  return buildChunk(0x0253F2F9, join(toBytes(0x00F2F900, 4), colors.flat()));
}
