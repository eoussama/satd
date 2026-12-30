import type { TSheetProperty } from "../enums/index.ts";
import type { ISheetPropertySpec } from "../types/index.ts";

import { ESheetProperty, ESheetPropertyKind } from "../enums/index.ts";



/**
 * @description
 * What a sheet knows of each property, by the name it is written under.
 * They stand in the order of the fields of a TextDraw, which is the order a printed sheet writes them in,
 * and the origin of a group comes last.
 * See "Properties" in docs/dsl.md.
 */
export const SHEET_PROPERTY_SPECS: Readonly<Record<TSheetProperty, ISheetPropertySpec>> = {
  [ESheetProperty.ID]: { name: ESheetProperty.ID, kind: ESheetPropertyKind.TEXT, count: 1, rule: true, group: false },
  [ESheetProperty.SCOPE]: { name: ESheetProperty.SCOPE, kind: ESheetPropertyKind.SCOPE, count: 1, rule: true, group: true },
  [ESheetProperty.TEXT]: { name: ESheetProperty.TEXT, kind: ESheetPropertyKind.TEXT, count: 1, rule: true, group: true },
  [ESheetProperty.POSITION]: { name: ESheetProperty.POSITION, kind: ESheetPropertyKind.FLOAT, count: 2, rule: true, group: false },
  [ESheetProperty.LETTER_SIZE]: { name: ESheetProperty.LETTER_SIZE, kind: ESheetPropertyKind.FLOAT, count: 2, rule: true, group: true },
  [ESheetProperty.TEXT_SIZE]: { name: ESheetProperty.TEXT_SIZE, kind: ESheetPropertyKind.FLOAT, count: 2, rule: true, group: true },
  [ESheetProperty.ALIGNMENT]: { name: ESheetProperty.ALIGNMENT, kind: ESheetPropertyKind.ALIGNMENT, count: 1, rule: true, group: true },
  [ESheetProperty.COLOR]: { name: ESheetProperty.COLOR, kind: ESheetPropertyKind.COLOR, count: 1, rule: true, group: true },
  [ESheetProperty.USE_BOX]: { name: ESheetProperty.USE_BOX, kind: ESheetPropertyKind.SWITCH, count: 1, rule: true, group: true },
  [ESheetProperty.BOX_COLOR]: { name: ESheetProperty.BOX_COLOR, kind: ESheetPropertyKind.COLOR, count: 1, rule: true, group: true },
  [ESheetProperty.SHADOW]: { name: ESheetProperty.SHADOW, kind: ESheetPropertyKind.NUMBER, count: 1, rule: true, group: true },
  [ESheetProperty.OUTLINE]: { name: ESheetProperty.OUTLINE, kind: ESheetPropertyKind.NUMBER, count: 1, rule: true, group: true },
  [ESheetProperty.BACKGROUND_COLOR]: { name: ESheetProperty.BACKGROUND_COLOR, kind: ESheetPropertyKind.COLOR, count: 1, rule: true, group: true },
  [ESheetProperty.FONT]: { name: ESheetProperty.FONT, kind: ESheetPropertyKind.FONT, count: 1, rule: true, group: true },
  [ESheetProperty.PROPORTIONAL]: { name: ESheetProperty.PROPORTIONAL, kind: ESheetPropertyKind.SWITCH, count: 1, rule: true, group: true },
  [ESheetProperty.SELECTABLE]: { name: ESheetProperty.SELECTABLE, kind: ESheetPropertyKind.SWITCH, count: 1, rule: true, group: true },
  [ESheetProperty.PREVIEW_MODEL]: { name: ESheetProperty.PREVIEW_MODEL, kind: ESheetPropertyKind.NUMBER, count: 1, rule: true, group: true },
  [ESheetProperty.PREVIEW_ROTATION]: { name: ESheetProperty.PREVIEW_ROTATION, kind: ESheetPropertyKind.FLOAT, count: 3, rule: true, group: true },
  [ESheetProperty.PREVIEW_ZOOM]: { name: ESheetProperty.PREVIEW_ZOOM, kind: ESheetPropertyKind.FLOAT, count: 1, rule: true, group: true },
  [ESheetProperty.PREVIEW_VEHICLE_COLORS]: { name: ESheetProperty.PREVIEW_VEHICLE_COLORS, kind: ESheetPropertyKind.NUMBER, count: 2, rule: true, group: true },
  [ESheetProperty.ORIGIN]: { name: ESheetProperty.ORIGIN, kind: ESheetPropertyKind.FLOAT, count: 2, rule: false, group: true },
};

/**
 * @description
 * Every property of a sheet, in the order a printed sheet writes them in, the origin of a group last
 */
export const SHEET_PROPERTIES: ReadonlyArray<ISheetPropertySpec> = Object.values(SHEET_PROPERTY_SPECS);
