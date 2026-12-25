/**
 * @description
 * The flags of an object's definition that bear on a picture.
 * A preview draws one object alone and directly, so of these only the one for a damaged version changes it.
 */
export const EObjectFlag = {
  /**
   * @description
   * The object is drawn after the other things of a scene
   */
  DRAW_LAST: 0x4,

  /**
   * @description
   * The object is drawn additively, and after the others
   */
  ADDITIVE: 0x8,

  /**
   * @description
   * The object does not write depth
   */
  NO_DEPTH_WRITE: 0x40,

  /**
   * @description
   * The object has a damaged version in its model file
   */
  DAMAGEABLE: 0x1000,

  /**
   * @description
   * The object is drawn without culling of back faces
   */
  NO_BACKFACE_CULLING: 0x200000,
} as const;

export type TObjectFlag = (typeof EObjectFlag)[keyof typeof EObjectFlag];
