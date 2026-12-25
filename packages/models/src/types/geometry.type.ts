import type { TNullable } from "@eoussama/core";

import type { IMaterial } from "./material.type.ts";
import type { IMesh } from "./mesh.type.ts";
import type { ISkin } from "./skin.type.ts";



/**
 * @description
 * A geometry of a clump: vertices, the triangles they make grouped by material, and the materials.
 * It is one shape. An atomic puts it on a frame.
 */
export interface IGeometry {

  /**
   * @description
   * What the geometry has and how it is lit, as a set of the bits of EGeometryFlag.
   * The two bits on texture coordinates are set from the number of sets, as the engine sets them.
   */
  readonly flags: number;

  /**
   * @description
   * How many vertices the geometry has, fewer than 65,536
   */
  readonly vertexCount: number;

  /**
   * @description
   * The place of each vertex, three floats each.
   * A geometry whose file holds no positions has every vertex at the origin, where the game has whatever its memory held.
   */
  readonly positions: Float32Array;

  /**
   * @description
   * The normal of each vertex, three floats each, or null when the file holds none
   */
  readonly normals: TNullable<Float32Array>;

  /**
   * @description
   * The color of each vertex, as four bytes each: red, green, blue and alpha. Null when the geometry has none.
   * For a geometry that has night colors too, these are the colors for the day.
   */
  readonly colors: TNullable<Uint8Array>;

  /**
   * @description
   * The color of each vertex for the night, as four bytes each, or null when the geometry has none
   */
  readonly nightColors: TNullable<Uint8Array>;

  /**
   * @description
   * The sets of texture coordinates, each two floats a vertex: u, which runs across a texture, then v, which runs down it
   */
  readonly textureCoordinates: ReadonlyArray<Float32Array>;

  /**
   * @description
   * Whether each mesh is one triangle strip, where triangle i is made of the indices i, i + 1 and i + 2 and every
   * second one is wound the other way. Otherwise every three indices of a mesh are a triangle.
   */
  readonly isStrip: boolean;

  /**
   * @description
   * The meshes, in the order they are drawn in
   */
  readonly meshes: ReadonlyArray<IMesh>;

  /**
   * @description
   * The materials, in the order of the material list
   */
  readonly materials: ReadonlyArray<IMaterial>;

  /**
   * @description
   * The skin of the geometry, or null for a geometry that bones do not move
   */
  readonly skin: TNullable<ISkin>;
}
