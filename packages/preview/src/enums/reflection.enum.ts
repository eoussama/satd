/**
 * @description
 * How the game lays the picture a surface of a vehicle reflects over what is drawn of it.
 * The name of the picture says which it is.
 * See "Reflections" in docs/models.md.
 */
export const EReflection = {
  /**
   * @description
   * Added to it: the picture is read by the way the surface faces, as chrome and glass have it
   */
  ADDED: "added",

  /**
   * @description
   * Blended over it: the picture is read by the second set of texture coordinates of the model, as paint has it.
   * The name of such a picture starts with an x.
   */
  BLENDED: "blended",
} as const;

export type TReflection = (typeof EReflection)[keyof typeof EReflection];
