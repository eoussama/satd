/**
 * @description
 * The chunks a model file is made of, numbered as RenderWare numbers them.
 * The struct and the extension every RenderWare file has are those of a texture dictionary.
 */
export const EModelChunkType = {
  /**
   * @description
   * A text, one byte for each character
   */
  STRING: 0x02,

  /**
   * @description
   * What names a texture: the name of the texture and that of its mask
   */
  TEXTURE: 0x06,

  /**
   * @description
   * A material: a color, how it gives light back, and the texture it is drawn with
   */
  MATERIAL: 0x07,

  /**
   * @description
   * The materials of a geometry
   */
  MATERIAL_LIST: 0x08,

  /**
   * @description
   * The frames of a clump: the places its atomics hang on, in a tree
   */
  FRAME_LIST: 0x0E,

  /**
   * @description
   * A geometry: vertices, triangles and the materials they are drawn with
   */
  GEOMETRY: 0x0F,

  /**
   * @description
   * A clump, which is a whole model
   */
  CLUMP: 0x10,

  /**
   * @description
   * A text, two bytes for each character
   */
  UNICODE_STRING: 0x13,

  /**
   * @description
   * An atomic, which binds a geometry to a frame and is the thing that is drawn
   */
  ATOMIC: 0x14,

  /**
   * @description
   * The geometries of a clump
   */
  GEOMETRY_LIST: 0x1A,
} as const;

export type TModelChunkType = (typeof EModelChunkType)[keyof typeof EModelChunkType];
