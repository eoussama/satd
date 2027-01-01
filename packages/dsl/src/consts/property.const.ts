import type { TSheetProperty } from "../enums/index.ts";
import type { ISheetPropertySpec } from "../types/index.ts";

import { ESheetProperty, ESheetPropertyKind } from "../enums/index.ts";



/**
 * @description
 * What a sheet knows of each property, by the name it is written under.
 * They stand in the order of the fields of a TextDraw, which is the order a printed sheet writes them in.
 * What is of a group alone comes after them, and so does what says how a copy stands to its prefab, which a printed rule begins with.
 * See "Properties" in docs/dsl.md.
 */
export const SHEET_PROPERTY_SPECS: Readonly<Record<TSheetProperty, ISheetPropertySpec>> = {
  [ESheetProperty.ID]: { name: ESheetProperty.ID, kind: ESheetPropertyKind.TEXT, count: 1, rule: true, group: true, shared: false },
  [ESheetProperty.SCOPE]: { name: ESheetProperty.SCOPE, kind: ESheetPropertyKind.SCOPE, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.TEXT]: { name: ESheetProperty.TEXT, kind: ESheetPropertyKind.TEXT, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.POSITION]: { name: ESheetProperty.POSITION, kind: ESheetPropertyKind.FLOAT, count: 2, rule: true, group: false, shared: false },
  [ESheetProperty.LETTER_SIZE]: { name: ESheetProperty.LETTER_SIZE, kind: ESheetPropertyKind.FLOAT, count: 2, rule: true, group: true, shared: true },
  [ESheetProperty.TEXT_SIZE]: { name: ESheetProperty.TEXT_SIZE, kind: ESheetPropertyKind.FLOAT, count: 2, rule: true, group: true, shared: true },
  [ESheetProperty.ALIGNMENT]: { name: ESheetProperty.ALIGNMENT, kind: ESheetPropertyKind.ALIGNMENT, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.COLOR]: { name: ESheetProperty.COLOR, kind: ESheetPropertyKind.COLOR, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.USE_BOX]: { name: ESheetProperty.USE_BOX, kind: ESheetPropertyKind.SWITCH, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.BOX_COLOR]: { name: ESheetProperty.BOX_COLOR, kind: ESheetPropertyKind.COLOR, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.SHADOW]: { name: ESheetProperty.SHADOW, kind: ESheetPropertyKind.NUMBER, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.OUTLINE]: { name: ESheetProperty.OUTLINE, kind: ESheetPropertyKind.NUMBER, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.BACKGROUND_COLOR]: { name: ESheetProperty.BACKGROUND_COLOR, kind: ESheetPropertyKind.COLOR, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.FONT]: { name: ESheetProperty.FONT, kind: ESheetPropertyKind.FONT, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.PROPORTIONAL]: { name: ESheetProperty.PROPORTIONAL, kind: ESheetPropertyKind.SWITCH, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.SELECTABLE]: { name: ESheetProperty.SELECTABLE, kind: ESheetPropertyKind.SWITCH, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.PREVIEW_MODEL]: { name: ESheetProperty.PREVIEW_MODEL, kind: ESheetPropertyKind.NUMBER, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.PREVIEW_ROTATION]: { name: ESheetProperty.PREVIEW_ROTATION, kind: ESheetPropertyKind.FLOAT, count: 3, rule: true, group: true, shared: true },
  [ESheetProperty.PREVIEW_ZOOM]: { name: ESheetProperty.PREVIEW_ZOOM, kind: ESheetPropertyKind.FLOAT, count: 1, rule: true, group: true, shared: true },
  [ESheetProperty.PREVIEW_VEHICLE_COLORS]: { name: ESheetProperty.PREVIEW_VEHICLE_COLORS, kind: ESheetPropertyKind.NUMBER, count: 2, rule: true, group: true, shared: true },
  [ESheetProperty.ORIGIN]: { name: ESheetProperty.ORIGIN, kind: ESheetPropertyKind.FLOAT, count: 2, rule: false, group: true, shared: false },
  [ESheetProperty.PART]: { name: ESheetProperty.PART, kind: ESheetPropertyKind.TEXT, count: 1, rule: true, group: true, shared: false },
  [ESheetProperty.OWN]: { name: ESheetProperty.OWN, kind: ESheetPropertyKind.PROPERTIES, count: 1, rule: true, group: false, shared: false },
  [ESheetProperty.PREFAB]: { name: ESheetProperty.PREFAB, kind: ESheetPropertyKind.TEXT, count: 2, rule: false, group: true, shared: false },
  [ESheetProperty.PREFAB_VERSION]: { name: ESheetProperty.PREFAB_VERSION, kind: ESheetPropertyKind.NUMBER, count: 1, rule: false, group: true, shared: false },
  [ESheetProperty.PREFAB_PLACE]: { name: ESheetProperty.PREFAB_PLACE, kind: ESheetPropertyKind.FLOAT, count: 2, rule: false, group: true, shared: false },
  [ESheetProperty.PREFAB_SCALE]: { name: ESheetProperty.PREFAB_SCALE, kind: ESheetPropertyKind.FLOAT, count: 2, rule: false, group: true, shared: false },
  [ESheetProperty.PREFAB_WITHOUT]: { name: ESheetProperty.PREFAB_WITHOUT, kind: ESheetPropertyKind.PARTS, count: 1, rule: false, group: true, shared: false },
  [ESheetProperty.PREFAB_ARRANGED]: { name: ESheetProperty.PREFAB_ARRANGED, kind: ESheetPropertyKind.SWITCH, count: 1, rule: false, group: true, shared: false },
  [ESheetProperty.PREFAB_SETTINGS]: { name: ESheetProperty.PREFAB_SETTINGS, kind: ESheetPropertyKind.GIVEN, count: 0, rule: false, group: true, shared: false },
  [ESheetProperty.PIECE]: { name: ESheetProperty.PIECE, kind: ESheetPropertyKind.PIECE, count: 2, rule: false, group: true, shared: false },
  [ESheetProperty.PIECE_PLACE]: { name: ESheetProperty.PIECE_PLACE, kind: ESheetPropertyKind.FLOAT, count: 4, rule: false, group: true, shared: false },
  [ESheetProperty.PIECE_SCREEN]: { name: ESheetProperty.PIECE_SCREEN, kind: ESheetPropertyKind.NUMBER, count: 2, rule: false, group: true, shared: false },
  [ESheetProperty.PIECE_SETTINGS]: { name: ESheetProperty.PIECE_SETTINGS, kind: ESheetPropertyKind.SETTINGS, count: 0, rule: false, group: true, shared: false },
  [ESheetProperty.PIECE_WITHOUT]: { name: ESheetProperty.PIECE_WITHOUT, kind: ESheetPropertyKind.PARTS, count: 1, rule: false, group: true, shared: false },
  [ESheetProperty.PIECE_ARRANGED]: { name: ESheetProperty.PIECE_ARRANGED, kind: ESheetPropertyKind.SWITCH, count: 1, rule: false, group: true, shared: false },
};

/**
 * @description
 * Every property of a sheet, in the order a printed sheet writes them in, the origin of a group last
 */
export const SHEET_PROPERTIES: ReadonlyArray<ISheetPropertySpec> = Object.values(SHEET_PROPERTY_SPECS);

/**
 * @description
 * The properties that say how a copy stands to its prefab, and what is ready-made to its recipe. The editor writes them, and they are first in their block.
 */
export const SHEET_COPY_PROPERTIES: ReadonlySet<TSheetProperty> = new Set<TSheetProperty>([
  ESheetProperty.PART,
  ESheetProperty.OWN,
  ESheetProperty.PREFAB,
  ESheetProperty.PREFAB_VERSION,
  ESheetProperty.PREFAB_PLACE,
  ESheetProperty.PREFAB_SCALE,
  ESheetProperty.PREFAB_WITHOUT,
  ESheetProperty.PREFAB_ARRANGED,
  ESheetProperty.PREFAB_SETTINGS,
  ESheetProperty.PIECE,
  ESheetProperty.PIECE_PLACE,
  ESheetProperty.PIECE_SCREEN,
  ESheetProperty.PIECE_SETTINGS,
  ESheetProperty.PIECE_WITHOUT,
  ESheetProperty.PIECE_ARRANGED,
]);
