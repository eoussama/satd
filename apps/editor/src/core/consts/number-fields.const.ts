import type { ITextDraw } from "@satd/model";

import type { INumberField } from "../types/property.type.ts";

import { t } from "@satd/language";
import { EProperty } from "../enums/property.enum.ts";



/*
 * The numbers of a TextDraw the panel edits, apart from its other fields: only the parts that show or list them ask for them.
 */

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
    property: EProperty.POSITION,
    label: "X",
    title: t("numberFields.positionX"),
    action: t("numberFields.move"),
    step: 1,
    read: textdraw => textdraw.position.x,
    write: (textdraw, x) => ({ ...textdraw, position: { ...textdraw.position, x } }),
  },
  positionY: {
    property: EProperty.POSITION,
    label: "Y",
    title: t("numberFields.positionY"),
    action: t("numberFields.move"),
    step: 1,
    read: textdraw => textdraw.position.y,
    write: (textdraw, y) => ({ ...textdraw, position: { ...textdraw.position, y } }),
  },
  letterX: {
    property: EProperty.LETTER_SIZE,
    label: "X",
    title: t("numberFields.letterSizeX"),
    action: t("numberFields.changeLetterSize"),
    step: 0.01,
    read: textdraw => textdraw.letterSize.x,
    write: (textdraw, x) => ({ ...textdraw, letterSize: { ...textdraw.letterSize, x } }),
  },
  letterY: {
    property: EProperty.LETTER_SIZE,
    label: "Y",
    title: t("numberFields.letterSizeY"),
    action: t("numberFields.changeLetterSize"),
    step: 0.01,
    read: textdraw => textdraw.letterSize.y,
    write: (textdraw, y) => ({ ...textdraw, letterSize: { ...textdraw.letterSize, y } }),
  },
  sizeX: {
    property: EProperty.TEXT_SIZE,
    label: "X",
    title: t("numberFields.textSizeX"),
    action: t("numberFields.changeTextSize"),
    step: 1,
    read: textdraw => textdraw.textSize.x,
    write: (textdraw, x) => ({ ...textdraw, textSize: { ...textdraw.textSize, x } }),
  },
  sizeY: {
    property: EProperty.TEXT_SIZE,
    label: "Y",
    title: t("numberFields.textSizeY"),
    action: t("numberFields.changeTextSize"),
    step: 1,
    read: textdraw => textdraw.textSize.y,
    write: (textdraw, y) => ({ ...textdraw, textSize: { ...textdraw.textSize, y } }),
  },
  outline: {
    property: EProperty.OUTLINE,
    label: t("numberFields.outline"),
    title: t("numberFields.outline"),
    action: t("numberFields.changeOutline"),
    step: 1,
    ...BYTE,
    read: textdraw => textdraw.outline,
    write: (textdraw, outline) => ({ ...textdraw, outline }),
  },
  shadow: {
    property: EProperty.SHADOW,
    label: t("numberFields.shadow"),
    title: t("numberFields.shadow"),
    action: t("numberFields.changeShadow"),
    step: 1,
    ...BYTE,
    read: textdraw => textdraw.shadow,
    write: (textdraw, shadow) => ({ ...textdraw, shadow }),
  },
  model: {
    property: EProperty.PREVIEW,
    label: "ID",
    title: t("numberFields.modelNumber"),
    action: t("numberFields.changeModel"),
    step: 1,
    ...WORD,
    read: textdraw => textdraw.preview.model,
    write: (textdraw, model) => withPreview(textdraw, { model }),
  },
  rotationX: {
    property: EProperty.PREVIEW,
    label: "X",
    title: t("numberFields.rotationX"),
    action: t("numberFields.rotateModel"),
    step: 1,
    read: textdraw => textdraw.preview.rotation.x,
    write: (textdraw, x) => withPreview(textdraw, { rotation: { ...textdraw.preview.rotation, x } }),
  },
  rotationY: {
    property: EProperty.PREVIEW,
    label: "Y",
    title: t("numberFields.rotationY"),
    action: t("numberFields.rotateModel"),
    step: 1,
    read: textdraw => textdraw.preview.rotation.y,
    write: (textdraw, y) => withPreview(textdraw, { rotation: { ...textdraw.preview.rotation, y } }),
  },
  rotationZ: {
    property: EProperty.PREVIEW,
    label: "Z",
    title: t("numberFields.rotationZ"),
    action: t("numberFields.rotateModel"),
    step: 1,
    read: textdraw => textdraw.preview.rotation.z,
    write: (textdraw, z) => withPreview(textdraw, { rotation: { ...textdraw.preview.rotation, z } }),
  },
  zoom: {
    property: EProperty.PREVIEW,
    label: "×",
    title: t("numberFields.zoom"),
    action: t("numberFields.zoomModel"),
    step: 0.05,
    read: textdraw => textdraw.preview.zoom,
    write: (textdraw, zoom) => withPreview(textdraw, { zoom }),
  },
  vehicleColor1: {
    property: EProperty.VEHICLE_COLORS,
    label: "1",
    title: t("numberFields.vehicleColor1"),
    action: t("numberFields.changeVehicleColor"),
    step: 1,
    ...WORD,
    read: textdraw => textdraw.preview.vehicleColors[0],
    write: (textdraw, color) => withPreview(textdraw, { vehicleColors: [color, textdraw.preview.vehicleColors[1]] }),
  },
  vehicleColor2: {
    property: EProperty.VEHICLE_COLORS,
    label: "2",
    title: t("numberFields.vehicleColor2"),
    action: t("numberFields.changeVehicleColor"),
    step: 1,
    ...WORD,
    read: textdraw => textdraw.preview.vehicleColors[1],
    write: (textdraw, color) => withPreview(textdraw, { vehicleColors: [textdraw.preview.vehicleColors[0], color] }),
  },
} as const satisfies Record<string, INumberField>;
