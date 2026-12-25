import type { TNullable } from "@eoussama/core";
import type { IAtomic, IBone, IClump, IFrame, IGeometry, IMaterial, IMatrix, IMesh, ISkin } from "@satd/models";

import type { TRgba } from "./texture.builder.ts";

import { EAtomicFlag, EGeometryFlag } from "@satd/models";

import { IDENTITY_MATRIX } from "../../src/consts/matrix.const.ts";



/**
 * @description
 * What a geometry built for a test is made from
 */
export interface IGeometryValues {

  /**
   * @description
   * The place of each vertex, as its x, y and z
   */
  readonly positions: ReadonlyArray<readonly [number, number, number]>;

  /**
   * @description
   * The triangles of its one mesh, each as the numbers of three vertices. They are left out when the meshes are given.
   */
  readonly triangles?: ReadonlyArray<readonly [number, number, number]>;

  /**
   * @description
   * Its meshes, when it has more than one or is made of strips
   */
  readonly meshes?: ReadonlyArray<IMesh>;

  /**
   * @description
   * Its flags beside the one for positions. Lit if not given.
   */
  readonly flags?: number;

  /**
   * @description
   * The normal of each vertex, which also sets the flag for normals
   */
  readonly normals?: ReadonlyArray<readonly [number, number, number]>;

  /**
   * @description
   * The color of each vertex, which also sets the flag for vertex colors
   */
  readonly colors?: ReadonlyArray<TRgba>;

  /**
   * @description
   * The texture coordinates of each vertex, which also sets the flag for one set of them
   */
  readonly coordinates?: ReadonlyArray<readonly [number, number]>;

  /**
   * @description
   * The second texture coordinates of each vertex, for a geometry that has the first
   */
  readonly secondCoordinates?: ReadonlyArray<readonly [number, number]>;

  /**
   * @description
   * Whether its meshes are strips
   */
  readonly isStrip?: boolean;

  /**
   * @description
   * Its materials. One white material if not given.
   */
  readonly materials?: ReadonlyArray<IMaterial>;

  /**
   * @description
   * Its skin, if bones move it
   */
  readonly skin?: ISkin;
}

/**
 * @description
 * Build a material as a model file holds one: white, with no texture, giving back all of the ambient light
 * and all of a directional one, unless told otherwise
 *
 * @param values - What differs from that
 * @returns The material
 */
export function buildMaterial(values: Partial<IMaterial> = {}): IMaterial {
  return { color: { red: 255, green: 255, blue: 255, alpha: 255 }, ambient: 1, specular: 0, diffuse: 1, texture: null, environmentMap: null, reflection: null, highlight: null, ...values };
}

/**
 * @description
 * Build a material that names a texture
 *
 * @param name - The name of the texture
 * @param values - What else differs from a white material
 * @returns The material
 */
export function buildTexturedMaterial(name: string, values: Partial<IMaterial> = {}): IMaterial {
  return buildMaterial({ texture: { name, maskName: "" }, ...values });
}

/**
 * @description
 * Build a mesh
 *
 * @param material - The place of its material among those of its geometry
 * @param indices - The numbers of its vertices
 * @returns The mesh
 */
export function buildMesh(material: number, indices: ReadonlyArray<number>): IMesh {
  return { material, indices: new Uint16Array(indices) };
}

/**
 * @description
 * Build a geometry as a model file holds one
 *
 * @param values - What it is made from
 * @returns The geometry
 */
export function buildGeometry(values: IGeometryValues): IGeometry {
  const { positions, triangles = [], normals, colors, coordinates, secondCoordinates, materials = [buildMaterial()] } = values;
  const flags = EGeometryFlag.POSITIONS
    | (values.flags ?? EGeometryFlag.LIGHT)
    | (normals ? EGeometryFlag.NORMALS : 0)
    | (colors ? EGeometryFlag.PRELIT : 0)
    | (coordinates ? secondCoordinates ? EGeometryFlag.TEXTURED2 : EGeometryFlag.TEXTURED : 0);

  return {
    flags,
    vertexCount: positions.length,
    positions: new Float32Array(positions.flat()),
    normals: normals ? new Float32Array(normals.flat()) : null,
    colors: colors ? new Uint8Array(colors.flat()) : null,
    nightColors: null,
    textureCoordinates: [coordinates, secondCoordinates].flatMap(set => set ? [new Float32Array(set.flat())] : []),
    isStrip: values.isStrip ?? false,
    meshes: values.meshes ?? [buildMesh(0, triangles.flat())],
    materials,
    skin: values.skin ?? null,
  };
}

/**
 * @description
 * Build a square that faces the camera of a preview when it stands on the camera's axis: it lies in the plane
 * of x and z, with its normals along y. Its corners are numbered from the top left of the picture, clockwise.
 *
 * @param half - Half the length of its sides
 * @param values - What differs from a lit square with one white material
 * @returns The geometry
 */
export function buildSquare(half: number, values: Partial<IGeometryValues> = {}): IGeometry {
  return buildGeometry({
    positions: [[half, 0, half], [-half, 0, half], [-half, 0, -half], [half, 0, -half]],
    triangles: [[0, 1, 2], [0, 2, 3]],
    ...values,
  });
}

/**
 * @description
 * Build a frame
 *
 * @param name - Its name
 * @param parent - The place of its parent among the frames, or null for the first frame
 * @param matrix - Where it is in its parent. Where the parent is if not given.
 * @param boneId - Its bone number, for a frame that is a bone
 * @param bones - The list of the bones, on the frame that holds it
 * @returns The frame
 */
export function buildFrame(name: string, parent: TNullable<number> = null, matrix: IMatrix = IDENTITY_MATRIX, boneId: TNullable<number> = null, bones: TNullable<ReadonlyArray<IBone>> = null): IFrame {
  return { name, matrix, parent, boneId, bones };
}

/**
 * @description
 * Build an atomic that is rendered
 *
 * @param frame - The place of its frame among the frames
 * @param geometry - The place of its geometry among the geometries
 * @param flags - Its flags. Rendered and tested for collisions if not given.
 * @returns The atomic
 */
export function buildAtomic(frame: number, geometry: number, flags: number = EAtomicFlag.RENDER | EAtomicFlag.COLLISION_TEST): IAtomic {
  return { frame, geometry, flags, pipeline: null };
}

/**
 * @description
 * Build a clump
 *
 * @param frames - Its frames
 * @param geometries - Its geometries
 * @param atomics - Its atomics. One for each geometry, all on the first frame, if not given.
 * @param values - What else it holds
 * @returns The clump
 */
export function buildClump(frames: ReadonlyArray<IFrame>, geometries: ReadonlyArray<IGeometry>, atomics: ReadonlyArray<IAtomic> = geometries.map((_, index) => buildAtomic(0, index)), values: Partial<IClump> = {}): IClump {
  return { frames, geometries, atomics, collision: null, customCollision: null, ...values };
}
