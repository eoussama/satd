import type { TSheetPropertyKind } from "../enums/index.ts";
import type { TSheetScalar } from "../types/index.ts";

import { EAlignment, EPieceKind, EScope } from "@satd/model";

import { ESheetPropertyKind } from "../enums/index.ts";



/**
 * @description
 * The words each kind of value has, each with what it stands for.
 * A kind that is written in numbers, in colors or in texts has none.
 * See "What a property takes" in docs/dsl.md.
 */
export const SHEET_KEYWORDS: Readonly<Record<TSheetPropertyKind, Readonly<Record<string, TSheetScalar>>>> = {
  [ESheetPropertyKind.FLOAT]: {},
  [ESheetPropertyKind.NUMBER]: {},
  [ESheetPropertyKind.COLOR]: {},
  [ESheetPropertyKind.TEXT]: {},
  [ESheetPropertyKind.SWITCH]: { true: true, false: false },
  [ESheetPropertyKind.SCOPE]: { global: EScope.GLOBAL, player: EScope.PLAYER },
  [ESheetPropertyKind.ALIGNMENT]: { left: EAlignment.LEFT, center: EAlignment.CENTER, right: EAlignment.RIGHT },
  [ESheetPropertyKind.FONT]: {},
  [ESheetPropertyKind.PROPERTIES]: {},
  [ESheetPropertyKind.PARTS]: {},
  [ESheetPropertyKind.PIECE]: Object.fromEntries(Object.values(EPieceKind).map(kind => [kind, kind])),
  [ESheetPropertyKind.SETTINGS]: {},
  [ESheetPropertyKind.GIVEN]: {},
};
