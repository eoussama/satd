/**
 * @description
 * What a script sets on a TextDraw after it creates it, one for each setter
 */
export const EPawnProperty = {
  LETTER_SIZE: "letterSize",
  TEXT_SIZE: "textSize",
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
  PREVIEW_MODEL: "previewModel",
  PREVIEW_ROTATION: "previewRotation",
  PREVIEW_VEHICLE_COLORS: "previewVehicleColors",
} as const;

export type TPawnProperty = (typeof EPawnProperty)[keyof typeof EPawnProperty];
