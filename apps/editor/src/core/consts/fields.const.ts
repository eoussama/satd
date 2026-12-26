import type { ITextDraw, TAlignment, TFont } from "@satd/model";

import type { IField, INumberField, TColorField, TToggleField } from "../types/property.type.ts";

import { EFont } from "@satd/model";



/**
 * @description
 * The least and the most a number the game keeps in 8 bits with a sign can be: the shadow and the outline
 */
const BYTE = { min: -128, max: 127, integer: true } as const;

/**
 * @description
 * The least and the most a number the game keeps in 16 bits with a sign can be: a model preview's model and vehicle colors
 */
const WORD = { min: -32768, max: 32767, integer: true } as const;

/**
 * @description
 * What each font is called, by the names open.mp gives the four that draw text (docs/scripting.md)
 */
export const FONT_TITLES: Readonly<Record<TFont, string>> = {
  [EFont.GOTHIC]: "Beckett Regular",
  [EFont.SUBTITLES]: "Aharoni Bold",
  [EFont.MENU]: "Bank Gothic",
  [EFont.PRICEDOWN]: "Pricedown",
  [EFont.SPRITE]: "Sprite",
  [EFont.PREVIEW]: "Model preview",
};

/**
 * @description
 * Make a TextDraw with another model preview, and everything else as it was
 *
 * @param textdraw - The TextDraw to change
 * @param preview - What of its preview changes
 * @returns The changed TextDraw
 */
function withPreview(textdraw: ITextDraw, preview: Partial<ITextDraw["preview"]>): ITextDraw {
  return { ...textdraw, preview: { ...textdraw.preview, ...preview } };
}

/**
 * @description
 * The numbers of a TextDraw the panel edits, each with how it is read, written, stepped and limited.
 * Positions and sizes step by a canvas unit, the letter size by a hundredth, as scripts write it, and degrees by one.
 * The shadow and the outline are whole numbers the game keeps in 8 bits, and the model and the vehicle colors in 16.
 */
export const NUMBER_FIELDS = {
  positionX: {
    label: "X",
    title: "Position X",
    action: "Move",
    step: 1,
    read: textdraw => textdraw.position.x,
    write: (textdraw, x) => ({ ...textdraw, position: { ...textdraw.position, x } }),
  },
  positionY: {
    label: "Y",
    title: "Position Y",
    action: "Move",
    step: 1,
    read: textdraw => textdraw.position.y,
    write: (textdraw, y) => ({ ...textdraw, position: { ...textdraw.position, y } }),
  },
  letterX: {
    label: "X",
    title: "Letter size X",
    action: "Change letter size",
    step: 0.01,
    read: textdraw => textdraw.letterSize.x,
    write: (textdraw, x) => ({ ...textdraw, letterSize: { ...textdraw.letterSize, x } }),
  },
  letterY: {
    label: "Y",
    title: "Letter size Y",
    action: "Change letter size",
    step: 0.01,
    read: textdraw => textdraw.letterSize.y,
    write: (textdraw, y) => ({ ...textdraw, letterSize: { ...textdraw.letterSize, y } }),
  },
  sizeX: {
    label: "X",
    title: "Text size X",
    action: "Change text size",
    step: 1,
    read: textdraw => textdraw.textSize.x,
    write: (textdraw, x) => ({ ...textdraw, textSize: { ...textdraw.textSize, x } }),
  },
  sizeY: {
    label: "Y",
    title: "Text size Y",
    action: "Change text size",
    step: 1,
    read: textdraw => textdraw.textSize.y,
    write: (textdraw, y) => ({ ...textdraw, textSize: { ...textdraw.textSize, y } }),
  },
  outline: {
    label: "O",
    title: "Outline",
    action: "Change outline",
    step: 1,
    ...BYTE,
    read: textdraw => textdraw.outline,
    write: (textdraw, outline) => ({ ...textdraw, outline }),
  },
  shadow: {
    label: "S",
    title: "Shadow",
    action: "Change shadow",
    step: 1,
    ...BYTE,
    read: textdraw => textdraw.shadow,
    write: (textdraw, shadow) => ({ ...textdraw, shadow }),
  },
  model: {
    label: "ID",
    title: "Model number",
    action: "Change model",
    step: 1,
    ...WORD,
    read: textdraw => textdraw.preview.model,
    write: (textdraw, model) => withPreview(textdraw, { model }),
  },
  rotationX: {
    label: "X",
    title: "Rotation X",
    action: "Rotate model",
    step: 1,
    read: textdraw => textdraw.preview.rotation.x,
    write: (textdraw, x) => withPreview(textdraw, { rotation: { ...textdraw.preview.rotation, x } }),
  },
  rotationY: {
    label: "Y",
    title: "Rotation Y",
    action: "Rotate model",
    step: 1,
    read: textdraw => textdraw.preview.rotation.y,
    write: (textdraw, y) => withPreview(textdraw, { rotation: { ...textdraw.preview.rotation, y } }),
  },
  rotationZ: {
    label: "Z",
    title: "Rotation Z",
    action: "Rotate model",
    step: 1,
    read: textdraw => textdraw.preview.rotation.z,
    write: (textdraw, z) => withPreview(textdraw, { rotation: { ...textdraw.preview.rotation, z } }),
  },
  zoom: {
    label: "×",
    title: "Zoom",
    action: "Zoom model",
    step: 0.05,
    read: textdraw => textdraw.preview.zoom,
    write: (textdraw, zoom) => withPreview(textdraw, { zoom }),
  },
  vehicleColor1: {
    label: "1",
    title: "Vehicle color 1",
    action: "Change vehicle color",
    step: 1,
    ...WORD,
    read: textdraw => textdraw.preview.vehicleColors[0],
    write: (textdraw, color) => withPreview(textdraw, { vehicleColors: [color, textdraw.preview.vehicleColors[1]] }),
  },
  vehicleColor2: {
    label: "2",
    title: "Vehicle color 2",
    action: "Change vehicle color",
    step: 1,
    ...WORD,
    read: textdraw => textdraw.preview.vehicleColors[1],
    write: (textdraw, color) => withPreview(textdraw, { vehicleColors: [textdraw.preview.vehicleColors[0], color] }),
  },
} as const satisfies Record<string, INumberField>;

/**
 * @description
 * The colors of a TextDraw the panel edits
 */
export const COLOR_FIELDS = {
  color: {
    title: "Color",
    action: "Change color",
    read: textdraw => textdraw.color,
    write: (textdraw, color) => ({ ...textdraw, color }),
  },
  boxColor: {
    title: "Box color",
    action: "Change box color",
    read: textdraw => textdraw.boxColor,
    write: (textdraw, boxColor) => ({ ...textdraw, boxColor }),
  },
  backgroundColor: {
    title: "Background color",
    action: "Change background color",
    read: textdraw => textdraw.backgroundColor,
    write: (textdraw, backgroundColor) => ({ ...textdraw, backgroundColor }),
  },
} as const satisfies Record<string, TColorField>;

/**
 * @description
 * What of a TextDraw is on or off, which the panel edits
 */
export const TOGGLE_FIELDS = {
  useBox: {
    title: "Use box",
    action: "Toggle box",
    read: textdraw => textdraw.useBox,
    write: (textdraw, useBox) => ({ ...textdraw, useBox }),
  },
  proportional: {
    title: "Proportional",
    action: "Toggle proportional",
    read: textdraw => textdraw.proportional,
    write: (textdraw, proportional) => ({ ...textdraw, proportional }),
  },
  selectable: {
    title: "Selectable",
    action: "Toggle selectable",
    read: textdraw => textdraw.selectable,
    write: (textdraw, selectable) => ({ ...textdraw, selectable }),
  },
} as const satisfies Record<string, TToggleField>;

/**
 * @description
 * The text of a TextDraw, as the panel edits it
 */
export const TEXT_FIELD: IField<string> = {
  title: "Text",
  action: "Edit text",
  read: textdraw => textdraw.text,
  write: (textdraw, text) => ({ ...textdraw, text }),
};

/**
 * @description
 * The font of a TextDraw, as the panel edits it
 */
export const FONT_FIELD: IField<TFont> = {
  title: "Font",
  action: "Change font",
  read: textdraw => textdraw.font,
  write: (textdraw, font) => ({ ...textdraw, font }),
};

/**
 * @description
 * The alignment of a TextDraw, as the panel edits it
 */
export const ALIGNMENT_FIELD: IField<TAlignment> = {
  title: "Alignment",
  action: "Align",
  read: textdraw => textdraw.alignment,
  write: (textdraw, alignment) => ({ ...textdraw, alignment }),
};
