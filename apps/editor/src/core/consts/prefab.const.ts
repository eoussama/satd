import type { TOwnField } from "@satd/model";

import { t } from "@satd/language";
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
  [EOwnField.SCOPE]: t("prefab.scope"),
  [EOwnField.TEXT]: t("prefab.text"),
  [EOwnField.POSITION]: t("prefab.position"),
  [EOwnField.LETTER_SIZE]: t("prefab.letterSize"),
  [EOwnField.TEXT_SIZE]: t("prefab.textSize"),
  [EOwnField.ALIGNMENT]: t("prefab.alignment"),
  [EOwnField.COLOR]: t("prefab.color"),
  [EOwnField.USE_BOX]: t("prefab.box"),
  [EOwnField.BOX_COLOR]: t("prefab.boxColor"),
  [EOwnField.SHADOW]: t("prefab.shadow"),
  [EOwnField.OUTLINE]: t("prefab.outline"),
  [EOwnField.BACKGROUND_COLOR]: t("prefab.backgroundColor"),
  [EOwnField.FONT]: t("prefab.font"),
  [EOwnField.PROPORTIONAL]: t("prefab.letterWidths"),
  [EOwnField.SELECTABLE]: t("prefab.clicks"),
  [EOwnField.MODEL]: t("prefab.model"),
  [EOwnField.ROTATION]: t("prefab.rotation"),
  [EOwnField.ZOOM]: t("prefab.zoom"),
  [EOwnField.VEHICLE_COLORS]: t("prefab.vehicleColors"),
};
