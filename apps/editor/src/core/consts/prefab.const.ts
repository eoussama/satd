import type { TOwnField } from "@satd/model";

import { EOwnField } from "@satd/model";



/**
 * @description
 * The version of the files prefabs are shared as. One of a later version is said to be, and not read in part.
 */
export const PREFAB_FILE_VERSION = 1;

/**
 * @description
 * The latest version a prefab from a file can be in: the end of the year 9999, in milliseconds since the first of January 1970.
 * A version is a time, and is shown as one, and what is changed on the prefab is counted on from it.
 */
export const LATEST_VERSION = Date.UTC(10_000, 0) - 1;

/**
 * @description
 * How far from the corner of the screen that of a prefab can be, along either axis, in canvas units. A copy is told where it stands by it, and one farther out
 * could end up at a number the game cannot hold, with which no project is read again.
 */
export const PREFAB_REACH = 1_000_000;

/**
 * @description
 * How large the small picture is of a prefab and of what comes ready-made, in CSS pixels
 */
export const PREFAB_PICTURE_SIZE = { width: 96, height: 54 } as const;

/**
 * @description
 * What the properties call each thing about a TextDraw that a copy of a prefab can have as its own
 */
export const OWN_FIELD_TITLES: Readonly<Record<TOwnField, string>> = {
  [EOwnField.SCOPE]: "Scope",
  [EOwnField.TEXT]: "Text",
  [EOwnField.POSITION]: "Position",
  [EOwnField.LETTER_SIZE]: "Letter size",
  [EOwnField.TEXT_SIZE]: "Text size",
  [EOwnField.ALIGNMENT]: "Alignment",
  [EOwnField.COLOR]: "Color",
  [EOwnField.USE_BOX]: "Box",
  [EOwnField.BOX_COLOR]: "Box color",
  [EOwnField.SHADOW]: "Shadow",
  [EOwnField.OUTLINE]: "Outline",
  [EOwnField.BACKGROUND_COLOR]: "Background color",
  [EOwnField.FONT]: "Font",
  [EOwnField.PROPORTIONAL]: "Letter widths",
  [EOwnField.SELECTABLE]: "Clicks",
  [EOwnField.MODEL]: "Model",
  [EOwnField.ROTATION]: "Rotation",
  [EOwnField.ZOOM]: "Zoom",
  [EOwnField.VEHICLE_COLORS]: "Vehicle colors",
};
