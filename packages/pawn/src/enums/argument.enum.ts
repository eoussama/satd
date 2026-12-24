/**
 * @description
 * The values a script passes for a TextDraw, each named after the field of the TextDraw it gives
 */
export const EPawnArgument = {
  X: "position.x",
  Y: "position.y",
  TEXT: "text",
  LETTER_WIDTH: "letterSize.x",
  LETTER_HEIGHT: "letterSize.y",
  TEXT_WIDTH: "textSize.x",
  TEXT_HEIGHT: "textSize.y",
  ALIGNMENT: "alignment",
  COLOR: "color",
  USE_BOX: "useBox",
  BOX_COLOR: "boxColor",
  SHADOW: "shadow",
  OUTLINE: "outline",
  BACKGROUND_COLOR: "backgroundColor",
  FONT: "font",
  PROPORTIONAL: "proportional",
  SELECTABLE: "selectable",
  PREVIEW_MODEL: "preview.model",
  PREVIEW_ROTATION_X: "preview.rotation.x",
  PREVIEW_ROTATION_Y: "preview.rotation.y",
  PREVIEW_ROTATION_Z: "preview.rotation.z",
  PREVIEW_ZOOM: "preview.zoom",
  VEHICLE_COLOR_1: "preview.vehicleColors[0]",
  VEHICLE_COLOR_2: "preview.vehicleColors[1]",
} as const;

export type TPawnArgument = (typeof EPawnArgument)[keyof typeof EPawnArgument];
