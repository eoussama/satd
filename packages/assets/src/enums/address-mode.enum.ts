/**
 * @description
 * What a texture can ask to be done beyond its edges, numbered as RenderWare numbers them.
 * A file made by a tool can hold a number that is none of them.
 */
export const EAddressMode = {
  WRAP: 1,
  MIRROR: 2,
  CLAMP: 3,
  BORDER: 4,
} as const;

export type TAddressMode = (typeof EAddressMode)[keyof typeof EAddressMode];
