/**
 * @description
 * What of a TextDraw in a prefab each copy of that can have its own of: its text and its colors. Each is named after its field of a TextDraw.
 */
export const ESettingField = {
  TEXT: "text",
  COLOR: "color",
  BOX_COLOR: "boxColor",
  BACKGROUND_COLOR: "backgroundColor",
} as const;

export type TSettingField = (typeof ESettingField)[keyof typeof ESettingField];
