/**
 * @description
 * The properties a sheet has, each named after its field of a TextDraw, in lower case with hyphens.
 * The origin is no field: it places a group. Nor are those of a copy of a prefab, which say which one it is of and how it stands to it,
 * and those of what is ready-made, which say what that is laid out from.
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
  PART: "part",
  OWN: "own",
  PREFAB: "prefab",
  PREFAB_VERSION: "prefab-version",
  PREFAB_PLACE: "prefab-place",
  PREFAB_SCALE: "prefab-scale",
  PREFAB_WITHOUT: "prefab-without",
  PREFAB_ARRANGED: "prefab-arranged",

  /**
   * @description
   * What a copy was given for the settings of its prefab: the name of each, and what it is after it
   */
  PREFAB_SETTINGS: "prefab-settings",
  PIECE: "piece",
  PIECE_PLACE: "piece-place",
  PIECE_SCREEN: "piece-screen",
  PIECE_SETTINGS: "piece-settings",
  PIECE_WITHOUT: "piece-without",
  PIECE_ARRANGED: "piece-arranged",
} as const;

export type TSheetProperty = (typeof ESheetProperty)[keyof typeof ESheetProperty];
