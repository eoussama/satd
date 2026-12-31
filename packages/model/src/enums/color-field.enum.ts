/**
 * @description
 * The colors of a TextDraw that can follow a color of a palette. Each is named after its field of a TextDraw.
 */
export const EColorField = {
  COLOR: "color",
  BOX_COLOR: "boxColor",
  BACKGROUND_COLOR: "backgroundColor",
} as const;

export type TColorField = (typeof EColorField)[keyof typeof EColorField];
