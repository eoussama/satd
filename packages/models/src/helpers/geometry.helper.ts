import type { TNullable, TResult } from "@eoussama/core";
import type { IChunk } from "@satd/assets";

import type { IGeometry, IMesh, ISkin } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { EGeometryFlag, EModelChunkType, EModelExtensionType, EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";
import { readFloats } from "./bytes.helper.ts";
import { checkChunkSize, findModelChunk, findStruct, locate, readExtension } from "./chunk.helper.ts";
import { readMaterials } from "./material.helper.ts";
import { readSkin } from "./skin.helper.ts";



/**
 * @description
 * How long what the struct of a geometry starts with is, in bytes:
 * its format and the numbers of its triangles, of its vertices and of its morph targets
 */
const GEOMETRY_HEADER_SIZE = 16;

/**
 * @description
 * The first RenderWare version whose geometries do not keep surface values after their first 16 bytes
 */
const FIRST_VERSION_WITHOUT_SURFACE_VALUES = 0x34001;

/**
 * @description
 * How long the surface values of a geometry of an older version are, in bytes: three floats
 */
const SURFACE_VALUES_SIZE = 12;

/**
 * @description
 * The number of vertices from which the engine refuses a geometry, since it numbers vertices in 16 bits
 */
const VERTEX_LIMIT = 65536;

/**
 * @description
 * The most sets of texture coordinates the engine has room for in a geometry
 */
const MAX_TEXTURE_COORDINATE_SETS = 8;

/**
 * @description
 * The bit of the format of a geometry that says its vertices are kept as one graphics card takes them
 */
const FORMAT_NATIVE = 0x01000000;

/**
 * @description
 * The bits of the format of a geometry that the engine keeps as its flags
 */
const FORMAT_FLAGS_MASK = 0xFF;

/**
 * @description
 * How long the color of a vertex is, in bytes: red, green, blue and alpha
 */
const COLOR_SIZE = 4;

/**
 * @description
 * How long a triangle is in the struct of a geometry, in bytes:
 * its second vertex, its first vertex, its material and its third vertex, 2 bytes each
 */
const TRIANGLE_SIZE = 8;

/**
 * @description
 * How long what a morph target starts with is, in bytes:
 * a sphere around its vertices, whether positions follow, and whether normals follow
 */
const MORPH_TARGET_HEADER_SIZE = 24;

/**
 * @description
 * How long what the meshes of a geometry start with is, in bytes:
 * flags, the number of meshes, and the number of indices in all of them together
 */
const MESHES_HEADER_SIZE = 12;

/**
 * @description
 * How long what a mesh starts with is, in bytes: the number of its indices and the index of its material
 */
const MESH_HEADER_SIZE = 8;

/**
 * @description
 * The bits of the flags of meshes by which the engine tells what the indices of a mesh make
 */
const MESH_PRIMITIVE_MASK = 0xFF;

/**
 * @description
 * What those bits hold for meshes that are triangle lists
 */
const MESH_TRIANGLE_LIST = 0;

/**
 * @description
 * What those bits hold for meshes that are triangle strips.
 * The engine knows fans, lines and points too, which no model of the game is made of.
 */
const MESH_TRIANGLE_STRIP = 1;

/**
 * @description
 * The bit of the flags of meshes that the engine draws without their indices, one vertex after the other.
 * It is the only other bit of the flags the engine looks at.
 */
const MESH_UNINDEXED = 0x100;

/**
 * @description
 * What the struct of a geometry holds for each vertex, and where its triangles are
 */
interface IVertices {

  /**
   * @description
   * The flags of the geometry, as the engine keeps them
   */
  readonly flags: number;

  /**
   * @description
   * How many vertices the geometry has
   */
  readonly vertexCount: number;

  /**
   * @description
   * The place of each vertex
   */
  readonly positions: Float32Array;

  /**
   * @description
   * The normal of each vertex, or null when the struct holds none
   */
  readonly normals: TNullable<Float32Array>;

  /**
   * @description
   * The color of each vertex, or null when the struct holds none
   */
  readonly colors: TNullable<Uint8Array>;

  /**
   * @description
   * The sets of texture coordinates
   */
  readonly textureCoordinates: ReadonlyArray<Float32Array>;

  /**
   * @description
   * Where the first triangle starts in the bytes of the file
   */
  readonly triangleOffset: number;

  /**
   * @description
   * How many triangles the struct holds, which is none for a geometry without vertices
   */
  readonly triangleCount: number;
}

/**
 * @description
 * The meshes of a geometry, and how their indices are read
 */
type TMeshes = Pick<IGeometry, "isStrip" | "meshes">;

/**
 * @description
 * What the extension of a geometry says about it. What it does not say is null.
 */
interface IGeometryExtension {

  /**
   * @description
   * The meshes of the geometry
   */
  readonly meshes: TNullable<TMeshes>;

  /**
   * @description
   * The skin of the geometry
   */
  readonly skin: TNullable<ISkin>;

  /**
   * @description
   * The vertex colors of the geometry for the night
   */
  readonly nightColors: TNullable<Uint8Array>;
}

/**
 * @description
 * Tell how many sets of texture coordinates a geometry has from its format, the way the engine does:
 * the number in the bits 16 to 23 when it is not 0, and otherwise 2 or 1 by the flags of the format
 *
 * @param format - The format of the geometry
 * @returns The number of sets
 */
function countTextureCoordinateSets(format: number): number {
  const count = (format >>> 16) & 0xFF;

  if (count !== 0) {
    return count;
  }

  if ((format & EGeometryFlag.TEXTURED2) !== 0) {
    return 2;
  }

  return (format & EGeometryFlag.TEXTURED) === 0 ? 0 : 1;
}

/**
 * @description
 * Work out the flags the engine keeps for a geometry: the low byte of its format,
 * with the two bits on texture coordinates set from the number of sets
 *
 * @param format - The format of the geometry
 * @param sets - How many sets of texture coordinates the geometry has
 * @returns The flags
 */
function toFlags(format: number, sets: number): number {
  const textured = sets === 0 ? 0 : sets === 1 ? EGeometryFlag.TEXTURED : EGeometryFlag.TEXTURED2;

  return (format & FORMAT_FLAGS_MASK & ~(EGeometryFlag.TEXTURED | EGeometryFlag.TEXTURED2)) | textured;
}

/**
 * @description
 * Read what the struct of a geometry holds for its vertices: a header, then colors, texture coordinates and triangles,
 * then the first morph target, which is a shape of the geometry: positions and normals.
 * Like the engine, it reads none of the three that come first for a geometry without vertices,
 * and reads one morph target whatever the header says. Any other morph target is left unread.
 * A native geometry is refused, and so are the counts the engine refuses. So is a geometry whose morph target
 * holds no positions for its vertices, which the engine would draw from whatever its memory held.
 *
 * @param bytes - The bytes of the file
 * @param struct - The struct of the geometry
 * @returns The vertices and where the triangles are, or an error that says what is wrong and where
 */
function readVertices(bytes: Uint8Array, struct: IChunk): TResult<ModelFileError, IVertices> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const format = view.getUint32(struct.start, true);
  const triangles = view.getInt32(struct.start + 4, true);
  const vertexCount = view.getInt32(struct.start + 8, true);
  const sets = countTextureCoordinateSets(format);

  if ((format & FORMAT_NATIVE) !== 0) {
    return [new ModelFileError(EModelFileErrorCode.UNSUPPORTED_GEOMETRY, "The geometry keeps its vertices as one graphics card takes them, which is not read", struct.start), null];
  }

  if (vertexCount < 0 || vertexCount >= VERTEX_LIMIT || triangles < 0 || sets > MAX_TEXTURE_COORDINATE_SETS) {
    return [new ModelFileError(EModelFileErrorCode.INVALID_COUNT, `The geometry says it has ${vertexCount} vertices, ${triangles} triangles and ${sets} sets of texture coordinates, and the engine takes fewer than ${VERTEX_LIMIT} vertices and ${MAX_TEXTURE_COORDINATE_SETS} sets at most`, struct.start), null];
  }

  const triangleCount = vertexCount === 0 ? 0 : triangles;
  const colorOffset = struct.start + GEOMETRY_HEADER_SIZE + (struct.version < FIRST_VERSION_WITHOUT_SURFACE_VALUES ? SURFACE_VALUES_SIZE : 0);
  const coordinateOffset = colorOffset + ((format & EGeometryFlag.PRELIT) === 0 ? 0 : vertexCount * COLOR_SIZE);
  const triangleOffset = coordinateOffset + sets * vertexCount * 8;
  const morphOffset = triangleOffset + triangleCount * TRIANGLE_SIZE;
  const what = `A geometry of ${vertexCount} vertices and ${triangleCount} triangles`;
  const headerError = checkChunkSize(struct, morphOffset + MORPH_TARGET_HEADER_SIZE - struct.start, what);

  if (headerError !== null) {
    return [headerError, null];
  }

  const hasPositions = view.getUint32(morphOffset + 16, true) !== 0;
  const hasNormals = view.getUint32(morphOffset + 20, true) !== 0;
  const positionOffset = morphOffset + MORPH_TARGET_HEADER_SIZE;
  const normalOffset = positionOffset + (hasPositions ? vertexCount * 12 : 0);

  if (vertexCount > 0 && !hasPositions) {
    return [new ModelFileError(EModelFileErrorCode.UNSUPPORTED_GEOMETRY, `The geometry has ${vertexCount} vertices and holds no positions for them`, morphOffset + 16), null];
  }

  const sizeError = checkChunkSize(struct, normalOffset + (hasNormals ? vertexCount * 12 : 0) - struct.start, what);

  if (sizeError !== null) {
    return [sizeError, null];
  }

  return [null, {
    flags: toFlags(format, sets),
    vertexCount,
    positions: readFloats(view, positionOffset, vertexCount * 3),
    normals: hasNormals ? readFloats(view, normalOffset, vertexCount * 3) : null,
    colors: coordinateOffset === colorOffset ? null : bytes.slice(colorOffset, coordinateOffset),
    textureCoordinates: Array.from({ length: sets }, (_, set) => readFloats(view, coordinateOffset + set * vertexCount * 8, vertexCount * 2)),
    triangleOffset,
    triangleCount,
  }];
}

/**
 * @description
 * Read the meshes of a geometry from the addition that holds them: flags, two counts, then for each mesh
 * the number of its indices, the index of its material, and the indices, 32 bits each in the file.
 * The engine keeps an index in 16 bits and drops the rest, and so does this.
 * It tells lists from strips by the low byte of the flags, and looks at one more bit, which is for meshes
 * drawn without their indices: those are refused here, like the meshes that are not made of triangles.
 * It does not check what a mesh names. Here a mesh that names a material or a vertex its geometry does not have
 * is refused, since nothing can be drawn with what is not there.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds the meshes
 * @param vertexCount - How many vertices the geometry has
 * @param materialCount - How many materials the geometry has
 * @returns The meshes in the order of the chunk, or an error that says what is wrong and where
 */
function readMeshes(bytes: Uint8Array, chunk: IChunk, vertexCount: number, materialCount: number): TResult<ModelFileError, TMeshes> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const headerError = checkChunkSize(chunk, MESHES_HEADER_SIZE, "The start of the meshes");

  if (headerError !== null) {
    return [headerError, null];
  }

  const flags = view.getUint32(chunk.start, true);
  const primitive = flags & MESH_PRIMITIVE_MASK;

  if ((primitive !== MESH_TRIANGLE_LIST && primitive !== MESH_TRIANGLE_STRIP) || (flags & MESH_UNINDEXED) !== 0) {
    return [new ModelFileError(EModelFileErrorCode.UNSUPPORTED_GEOMETRY, `The meshes have the flags 0x${flags.toString(16)}, and only triangle lists and triangle strips are read`, chunk.start), null];
  }

  const meshCount = view.getUint32(chunk.start + 4, true) & 0xFFFF;
  const meshes: Array<IMesh> = [];
  let position = chunk.start + MESHES_HEADER_SIZE;

  for (let index = 0; index < meshCount; index++) {
    const meshError = checkChunkSize({ ...chunk, start: position }, MESH_HEADER_SIZE, "The start of a mesh");

    if (meshError !== null) {
      return [locate(meshError, `mesh ${index}`), null];
    }

    const count = view.getUint32(position, true);
    const material = view.getInt32(position + 4, true);
    const sizeError = checkChunkSize({ ...chunk, start: position }, MESH_HEADER_SIZE + count * 4, `A mesh of ${count} indices`);

    if (sizeError !== null) {
      return [locate(sizeError, `mesh ${index}`), null];
    }

    if (material < 0 || material >= materialCount) {
      return [locate(new ModelFileError(EModelFileErrorCode.INVALID_INDEX, `The mesh names material ${material}, and its geometry has ${materialCount}`, position + 4), `mesh ${index}`), null];
    }

    const indices = Uint16Array.from({ length: count }, (_, place) => view.getUint32(position + MESH_HEADER_SIZE + place * 4, true));
    const stray = indices.findIndex(vertex => vertex >= vertexCount);

    if (stray !== -1) {
      return [locate(new ModelFileError(EModelFileErrorCode.INVALID_INDEX, `The mesh names vertex ${indices[stray]}, and its geometry has ${vertexCount}`, position + MESH_HEADER_SIZE + stray * 4), `mesh ${index}`), null];
    }

    meshes.push({ material, indices });
    position += MESH_HEADER_SIZE + count * 4;
  }

  return [null, { isStrip: primitive === MESH_TRIANGLE_STRIP, meshes }];
}

/**
 * @description
 * Make the meshes of a geometry that has none in its extension from its triangles, as the engine does:
 * one mesh of triangle lists for each material that a triangle names.
 * The engine orders such meshes by what it knows of their textures once it has loaded them.
 * Here they are in the order of the material list, and the triangles of each in the order of the file.
 *
 * @param bytes - The bytes of the file
 * @param vertices - The vertices of the geometry, which say where its triangles are
 * @param materialCount - How many materials the geometry has
 * @returns The meshes, or an error if a triangle names a material or a vertex the geometry does not have
 */
function buildMeshes(bytes: Uint8Array, vertices: IVertices, materialCount: number): TResult<ModelFileError, TMeshes> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const groups = new Map<number, Array<number>>();

  for (let index = 0; index < vertices.triangleCount; index++) {
    const offset = vertices.triangleOffset + index * TRIANGLE_SIZE;
    const corners = [view.getUint16(offset + 2, true), view.getUint16(offset, true), view.getUint16(offset + 6, true)];
    const material = view.getUint16(offset + 4, true);

    if (material >= materialCount || corners.some(vertex => vertex >= vertices.vertexCount)) {
      return [locate(new ModelFileError(EModelFileErrorCode.INVALID_INDEX, `The triangle names material ${material} and the vertices ${corners.join(", ")}, and its geometry has ${materialCount} materials and ${vertices.vertexCount} vertices`, offset), `triangle ${index}`), null];
    }

    const group = groups.get(material) ?? [];

    group.push(...corners);
    groups.set(material, group);
  }

  const meshes = Array.from(groups, ([material, indices]) => ({ material, indices: Uint16Array.from(indices) }));

  return [null, { isStrip: false, meshes: meshes.sort((first, second) => first.material - second.material) }];
}

/**
 * @description
 * Read the vertex colors of a geometry for the night from the addition of the game that holds them:
 * a number that is 0 when nothing follows, then a color for each vertex
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds the colors
 * @param vertexCount - How many vertices the geometry has
 * @returns The colors, null when the addition holds none, or an error if it is too short
 */
function readNightColors(bytes: Uint8Array, chunk: IChunk, vertexCount: number): TResult<ModelFileError, TNullable<Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const flagError = checkChunkSize(chunk, 4, "The start of the night colors");

  if (flagError !== null) {
    return [flagError, null];
  }

  if (view.getUint32(chunk.start, true) === 0) {
    return [null, null];
  }

  const sizeError = checkChunkSize(chunk, 4 + vertexCount * COLOR_SIZE, `The night colors of ${vertexCount} vertices`);

  return sizeError === null ? [null, bytes.slice(chunk.start + 4, chunk.start + 4 + vertexCount * COLOR_SIZE)] : [sizeError, null];
}

/**
 * @description
 * Read what the additions of the extension of a geometry say about it: its meshes, its skin and its night colors.
 * Any other addition is stepped over, whatever it holds.
 *
 * @param bytes - The bytes of the file
 * @param chunks - The additions of the extension
 * @param vertexCount - How many vertices the geometry has
 * @param materialCount - How many materials the geometry has
 * @returns What the extension says, or an error that says what is wrong with one of its additions
 */
function readGeometryExtension(bytes: Uint8Array, chunks: ReadonlyArray<IChunk>, vertexCount: number, materialCount: number): TResult<ModelFileError, IGeometryExtension> {
  let extension: IGeometryExtension = { meshes: null, skin: null, nightColors: null };

  for (const chunk of chunks) {
    if (chunk.type === EModelExtensionType.MESHES) {
      const [error, meshes] = readMeshes(bytes, chunk, vertexCount, materialCount);

      if (error !== null) {
        return [error, null];
      }

      extension = { ...extension, meshes };
    }
    else if (chunk.type === EModelExtensionType.SKIN) {
      const [error, skin] = readSkin(bytes, chunk, vertexCount);

      if (error !== null) {
        return [error, null];
      }

      extension = { ...extension, skin };
    }
    else if (chunk.type === EModelExtensionType.NIGHT_COLORS) {
      const [error, nightColors] = readNightColors(bytes, chunk, vertexCount);

      if (error !== null) {
        return [error, null];
      }

      extension = { ...extension, nightColors };
    }
  }

  return [null, extension];
}

/**
 * @description
 * Read a geometry: its vertices, its materials, and from its extension its meshes, its skin and its night colors.
 * What is drawn is the meshes, which hold the triangles grouped by material. A geometry whose extension has none
 * gets them made from the triangles of its struct, which are not looked at otherwise.
 * Nothing of what comes back shows the bytes it was read from.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the geometry
 * @returns The geometry, or an error that says what is wrong with it and where
 */
export function readGeometry(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, IGeometry> {
  const [structError, struct] = findStruct(bytes, chunk, GEOMETRY_HEADER_SIZE, "a geometry");

  if (structError !== null) {
    return [structError, null];
  }

  const [verticesError, vertices] = readVertices(bytes, struct);

  if (verticesError !== null) {
    return [verticesError, null];
  }

  const [listError, list] = findModelChunk(bytes, struct.end, chunk.end, EModelChunkType.MATERIAL_LIST);

  if (listError !== null) {
    return [listError, null];
  }

  const [materialsError, materials] = readMaterials(bytes, list);

  if (materialsError !== null) {
    return [materialsError, null];
  }

  const [extensionError, extension] = readExtension(bytes, list.end, chunk.end);

  if (extensionError !== null) {
    return [extensionError, null];
  }

  const [additionError, additions] = readGeometryExtension(bytes, extension.chunks, vertices.vertexCount, materials.length);

  if (additionError !== null) {
    return [additionError, null];
  }

  const [meshesError, meshes] = isNil(additions.meshes) ? buildMeshes(bytes, vertices, materials.length) : [null, additions.meshes];

  if (meshesError !== null) {
    return [meshesError, null];
  }

  return [null, {
    flags: vertices.flags,
    vertexCount: vertices.vertexCount,
    positions: vertices.positions,
    normals: vertices.normals,
    colors: vertices.colors,
    nightColors: additions.nightColors,
    textureCoordinates: vertices.textureCoordinates,
    isStrip: meshes.isStrip,
    meshes: meshes.meshes,
    materials,
    skin: additions.skin,
  }];
}
