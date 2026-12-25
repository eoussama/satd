/**
 * @description
 * A mesh of a geometry: the triangles that are drawn in one call, with one material
 */
export interface IMesh {

  /**
   * @description
   * The place of the mesh's material among the materials of its geometry
   */
  readonly material: number;

  /**
   * @description
   * The numbers of the vertices of the mesh.
   * In a geometry of triangle lists every three are a triangle, and in one of strips they are one strip.
   */
  readonly indices: Uint16Array;
}
