import type { IStageTheme } from "../core/types/theme.type.ts";



/**
 * @description
 * A theme of the stage for the tests, in which every color is called after what it colors,
 * so that a test reads what was drawn in a color by the name of the thing
 */
export const TEST_THEME: IStageTheme = {
  surround: "surround",
  screen: "screen",
  checkerLight: "checker-light",
  checkerDark: "checker-dark",
  frame: "frame",
  label: "label",
  outline: "outline",
  name: "name",
  text: "text",
  outerOutline: "outline",
  outerText: "text",
  shade: "shade",
  grid: "grid",
  ruler: "ruler",
  edge: "edge",
  mark: "mark",
  select: "select",
  casing: "casing",
  readout: "readout",
  onSelect: "on-select",
  wrong: "wrong",
  guide: "guide",
  onGuide: "on-guide",
  guideline: "guideline",
  font: "Inter",
};
