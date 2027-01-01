import type { TColorField, TSettingField } from "@satd/model";

import type { TSheetProperty } from "../enums/index.ts";
import type { TSheetFields } from "../types/index.ts";

import { DEFAULT_TEXTDRAW, EColorField, ESettingField } from "@satd/model";

import { ESheetProperty } from "../enums/index.ts";



/**
 * @description
 * What each property has when nobody writes it: the defaults of a TextDraw, laid out the way a sheet writes one.
 * An id has no default, since each TextDraw has its own, and the origin of a group is the top left of what holds it.
 * What is a part of no prefab has false in place of the part, since a part can be named by an empty text.
 */
export const DEFAULT_SHEET_FIELDS: TSheetFields = {
  [ESheetProperty.ID]: [""],
  [ESheetProperty.SCOPE]: [DEFAULT_TEXTDRAW.scope],
  [ESheetProperty.TEXT]: [DEFAULT_TEXTDRAW.text],
  [ESheetProperty.POSITION]: [DEFAULT_TEXTDRAW.position.x, DEFAULT_TEXTDRAW.position.y],
  [ESheetProperty.LETTER_SIZE]: [DEFAULT_TEXTDRAW.letterSize.x, DEFAULT_TEXTDRAW.letterSize.y],
  [ESheetProperty.TEXT_SIZE]: [DEFAULT_TEXTDRAW.textSize.x, DEFAULT_TEXTDRAW.textSize.y],
  [ESheetProperty.ALIGNMENT]: [DEFAULT_TEXTDRAW.alignment],
  [ESheetProperty.COLOR]: [DEFAULT_TEXTDRAW.color],
  [ESheetProperty.USE_BOX]: [DEFAULT_TEXTDRAW.useBox],
  [ESheetProperty.BOX_COLOR]: [DEFAULT_TEXTDRAW.boxColor],
  [ESheetProperty.SHADOW]: [DEFAULT_TEXTDRAW.shadow],
  [ESheetProperty.OUTLINE]: [DEFAULT_TEXTDRAW.outline],
  [ESheetProperty.BACKGROUND_COLOR]: [DEFAULT_TEXTDRAW.backgroundColor],
  [ESheetProperty.FONT]: [DEFAULT_TEXTDRAW.font],
  [ESheetProperty.PROPORTIONAL]: [DEFAULT_TEXTDRAW.proportional],
  [ESheetProperty.SELECTABLE]: [DEFAULT_TEXTDRAW.selectable],
  [ESheetProperty.PREVIEW_MODEL]: [DEFAULT_TEXTDRAW.preview.model],
  [ESheetProperty.PREVIEW_ROTATION]: [DEFAULT_TEXTDRAW.preview.rotation.x, DEFAULT_TEXTDRAW.preview.rotation.y, DEFAULT_TEXTDRAW.preview.rotation.z],
  [ESheetProperty.PREVIEW_ZOOM]: [DEFAULT_TEXTDRAW.preview.zoom],
  [ESheetProperty.PREVIEW_VEHICLE_COLORS]: [...DEFAULT_TEXTDRAW.preview.vehicleColors],
  [ESheetProperty.ORIGIN]: [0, 0],
  [ESheetProperty.PART]: [false],
  [ESheetProperty.OWN]: [""],
  [ESheetProperty.PREFAB]: ["", ""],
  [ESheetProperty.PREFAB_VERSION]: [0],
  [ESheetProperty.PREFAB_PLACE]: [0, 0],
  [ESheetProperty.PREFAB_SCALE]: [1, 1],
  [ESheetProperty.PREFAB_WITHOUT]: [""],
  [ESheetProperty.PREFAB_ARRANGED]: [false],
  [ESheetProperty.PREFAB_SETTINGS]: [],
  [ESheetProperty.PIECE]: ["", 0],
  [ESheetProperty.PIECE_PLACE]: [0, 0, 0, 0],
  [ESheetProperty.PIECE_SCREEN]: [0, 0],
  [ESheetProperty.PIECE_SETTINGS]: [],
  [ESheetProperty.PIECE_WITHOUT]: [""],
  [ESheetProperty.PIECE_ARRANGED]: [false],
};

/**
 * @description
 * The property a sheet writes each field of a TextDraw as, by the name of the field.
 * A model preview is not among them, as each of its own fields has a property, nor is the group, which where a rule stands tells.
 */
export const FIELD_PROPERTIES: Readonly<Record<string, TSheetProperty>> = {
  scope: ESheetProperty.SCOPE,
  text: ESheetProperty.TEXT,
  position: ESheetProperty.POSITION,
  letterSize: ESheetProperty.LETTER_SIZE,
  textSize: ESheetProperty.TEXT_SIZE,
  alignment: ESheetProperty.ALIGNMENT,
  color: ESheetProperty.COLOR,
  useBox: ESheetProperty.USE_BOX,
  boxColor: ESheetProperty.BOX_COLOR,
  shadow: ESheetProperty.SHADOW,
  outline: ESheetProperty.OUTLINE,
  backgroundColor: ESheetProperty.BACKGROUND_COLOR,
  font: ESheetProperty.FONT,
  proportional: ESheetProperty.PROPORTIONAL,
  selectable: ESheetProperty.SELECTABLE,
  part: ESheetProperty.PART,
  own: ESheetProperty.OWN,
};

/**
 * @description
 * The field each property sets that takes a color, which can follow one of a palette
 */
export const COLOR_FIELDS: ReadonlyMap<TSheetProperty, TColorField> = new Map<TSheetProperty, TColorField>([
  [ESheetProperty.COLOR, EColorField.COLOR],
  [ESheetProperty.BOX_COLOR, EColorField.BOX_COLOR],
  [ESheetProperty.BACKGROUND_COLOR, EColorField.BACKGROUND_COLOR],
]);

/**
 * @description
 * The field each property sets that can take a setting of a prefab
 */
export const SETTING_FIELDS: ReadonlyMap<TSheetProperty, TSettingField> = new Map<TSheetProperty, TSettingField>([
  [ESheetProperty.TEXT, ESettingField.TEXT],
  ...COLOR_FIELDS,
]);

/**
 * @description
 * The property a sheet writes each field of a model preview as, by the name of the field
 */
export const PREVIEW_FIELD_PROPERTIES: Readonly<Record<string, TSheetProperty>> = {
  model: ESheetProperty.PREVIEW_MODEL,
  rotation: ESheetProperty.PREVIEW_ROTATION,
  zoom: ESheetProperty.PREVIEW_ZOOM,
  vehicleColors: ESheetProperty.PREVIEW_VEHICLE_COLORS,
};
