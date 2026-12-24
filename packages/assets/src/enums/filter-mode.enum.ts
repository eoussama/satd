/**
 * @description
 * The ways a texture can ask to be sampled, numbered as RenderWare numbers them.
 * A file made by a tool can hold a number that is none of them.
 * The game sets the filter itself when it draws text and sprites, so a renderer does not take its sampling from here.
 */
export const EFilterMode = {
  NEAREST: 1,
  LINEAR: 2,
  MIP_NEAREST: 3,
  MIP_LINEAR: 4,
  LINEAR_MIP_NEAREST: 5,
  LINEAR_MIP_LINEAR: 6,
} as const;

export type TFilterMode = (typeof EFilterMode)[keyof typeof EFilterMode];
