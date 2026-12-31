/**
 * @description
 * What can be set on what comes ready-made, by the names a file and the text have for it. No kind has all of them: PIECE_SETTINGS tells which it has.
 */
export const EPieceSetting = {
  BACKGROUND: "background",
  BAR_COLOR: "bar-color",
  BAR_HEIGHT: "bar-height",
  BORDER: "border",
  COLOR: "color",
  CORNER: "corner",
  DIRECTION: "direction",
  DOTS: "dots",
  FROM: "from",
  FULL: "full",
  MIDDLE: "middle",
  STEPS: "steps",
  TEXT: "text",
  TEXT_COLOR: "text-color",
  TEXT_KIND: "text-kind",
  THICKNESS: "thickness",
  TO: "to",
} as const;

export type TPieceSetting = (typeof EPieceSetting)[keyof typeof EPieceSetting];
