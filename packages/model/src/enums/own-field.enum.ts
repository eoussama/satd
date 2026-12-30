/**
 * @description
 * What of a TextDraw a copy of it can have as its own: everything the game is given of it, a model preview taken apart.
 * Each is named after its field of a TextDraw, or of its model preview.
 */
export const EOwnField = {
  SCOPE: "scope",
  TEXT: "text",
  POSITION: "position",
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
  MODEL: "model",
  ROTATION: "rotation",
  ZOOM: "zoom",
  VEHICLE_COLORS: "vehicleColors",
} as const;

export type TOwnField = (typeof EOwnField)[keyof typeof EOwnField];
