import { ETextDrawKind } from "./textdraw-kind.enum.ts";



/**
 * @description
 * What the tools of the toolbox put on the canvas: a TextDraw of each kind, and a prefab
 */
export const EToolKind = {
  ...ETextDrawKind,

  /**
   * @description
   * A copy of a prefab, which is several TextDraws in a group
   */
  PREFAB: "prefab",
} as const;

/**
 * @description
 * Type definition for EToolKind values
 */
export type TToolKind = (typeof EToolKind)[keyof typeof EToolKind];
