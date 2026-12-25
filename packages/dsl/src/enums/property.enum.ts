/**
 * @description
 * The properties a sheet has, each named after its field of a TextDraw, in lower case with hyphens.
 * The origin is the one that is no field: it places a group.
 * See "Properties" in docs/dsl.md.
 */
export const ESheetProperty = {
  ID: "id",
  SCOPE: "scope",
  TEXT: "text",
  POSITION: "position",
  LETTER_SIZE: "letter-size",
  TEXT_SIZE: "text-size",
  ALIGNMENT: "alignment",
  COLOR: "color",
  USE_BOX: "use-box",
  BOX_COLOR: "box-color",
  SHADOW: "shadow",
  OUTLINE: "outline",
  BACKGROUND_COLOR: "background-color",
  FONT: "font",
  PROPORTIONAL: "proportional",
  SELECTABLE: "selectable",
  PREVIEW_MODEL: "preview-model",
  PREVIEW_ROTATION: "preview-rotation",
  PREVIEW_ZOOM: "preview-zoom",
  PREVIEW_VEHICLE_COLORS: "preview-vehicle-colors",
  ORIGIN: "origin",
} as const;

export type TSheetProperty = (typeof ESheetProperty)[keyof typeof ESheetProperty];
