import type { TOwnField } from "@satd/model";

import { EOwnField } from "@satd/model";



/**
 * @description
 * The version of the files prefabs are shared as. One of a later version is said to be, and not read in part.
 */
export const PREFAB_FILE_VERSION = 1;

/**
 * @description
 * How large the small picture of a prefab is, in CSS pixels
 */
export const PREFAB_PICTURE_SIZE = { width: 148, height: 84 } as const;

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
