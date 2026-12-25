/**
 * @description
 * What the flags of a geometry say: what it has for each vertex, and how the engine lights it
 */
export const EGeometryFlag = {
  /**
   * @description
   * The geometry was made for triangle strips. What is drawn goes by its meshes, not by this.
   */
  TRI_STRIP: 0x01,

  /**
   * @description
   * It has positions
   */
  POSITIONS: 0x02,

  /**
   * @description
   * It has one set of texture coordinates
   */
  TEXTURED: 0x04,

  /**
   * @description
   * It has a color for each vertex
   */
  PRELIT: 0x08,

  /**
   * @description
   * It has a normal for each vertex. Without them no directional light is applied.
   */
  NORMALS: 0x10,

  /**
   * @description
   * It is lit. Without this the engine turns lighting off for it.
   */
  LIGHT: 0x20,

  /**
   * @description
   * The color of each material multiplies what is drawn with it. Without this the color of a material is not used.
   */
  MODULATE: 0x40,

  /**
   * @description
   * It has two sets of texture coordinates or more
   */
  TEXTURED2: 0x80,
} as const;

export type TGeometryFlag = (typeof EGeometryFlag)[keyof typeof EGeometryFlag];
