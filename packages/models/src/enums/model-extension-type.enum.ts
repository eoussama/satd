/**
 * @description
 * The additions a preview reads in the extensions of a model file, each numbered as the code that made it numbers it.
 * The upper 24 bits of a number name who made the addition: 0x0253F2 is Rockstar.
 * An addition of any other type is stepped over by its size.
 */
export const EModelExtensionType = {
  /**
   * @description
   * In a geometry: the skin, which is the bones and the weights of each vertex
   */
  SKIN: 0x00000116,

  /**
   * @description
   * In a frame: the frame's bone number, and on one frame of a skin the list of all its bones
   */
  BONES: 0x0000011E,

  /**
   * @description
   * In a material: an effect of the engine's own, which for the game's files is an environment map
   */
  MATERIAL_EFFECTS: 0x00000120,

  /**
   * @description
   * In a geometry: the meshes, which are the triangles again, grouped by material
   */
  MESHES: 0x0000050E,

  /**
   * @description
   * In a material: a specular highlight
   */
  HIGHLIGHT: 0x0253F2F6,

  /**
   * @description
   * In a geometry: a second set of vertex colors, for the night
   */
  NIGHT_COLORS: 0x0253F2F9,

  /**
   * @description
   * In a material: how the environment map is laid on
   */
  REFLECTION: 0x0253F2FC,

  /**
   * @description
   * In a frame: the frame's name, by which the game tells the parts of a model apart
   */
  FRAME_NAME: 0x0253F2FE,
} as const;

export type TModelExtensionType = (typeof EModelExtensionType)[keyof typeof EModelExtensionType];
