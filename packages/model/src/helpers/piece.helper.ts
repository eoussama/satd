import type { TNullable } from "@eoussama/core";

import type { TPieceKind, TPieceSetting } from "../enums/index.ts";
import type { TPieceSettingInfo, TPieceValue, TPieceValues } from "../types/index.ts";

import { PIECE_SETTINGS } from "../consts/index.ts";
import { EPieceValue } from "../enums/index.ts";



/**
 * @description
 * Find a setting of something ready-made
 *
 * @param kind - What it is
 * @param key - What the setting is called
 * @returns The setting, or null where it has none of that name
 */
export function findPieceSetting(kind: TPieceKind, key: TPieceSetting): TNullable<TPieceSettingInfo> {
  return PIECE_SETTINGS[kind].find(setting => setting.key === key) ?? null;
}

/**
 * @description
 * Check if a setting of something ready-made can be set to a value
 *
 * @param setting - The setting
 * @param value - The value, which can be anything
 * @returns True if it is one the setting takes
 */
export function isPieceValue(setting: TPieceSettingInfo, value: unknown): value is TPieceValue {
  switch (setting.kind) {
    case EPieceValue.COLOR:
      return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xFFFFFFFF;

    case EPieceValue.TEXT:
      return typeof value === "string";

    case EPieceValue.NUMBER:
      return typeof value === "number" && value >= setting.least && value <= setting.most && (!setting.isWhole || Number.isInteger(value));

    case EPieceValue.CHOICE:
      return setting.choices.includes(value as TPieceValue);
  }
}

/**
 * @description
 * Give something ready-made a value for each of its settings
 *
 * @param kind - What it is
 * @param values - What is known of them, nothing unless given. What the kind has no setting for is left out.
 * @returns All of them, each as it is given or as it starts
 */
export function createPieceValues(kind: TPieceKind, values: TPieceValues = {}): TPieceValues {
  return Object.fromEntries(PIECE_SETTINGS[kind].map(({ initial, key }) => [key, values[key] ?? initial]));
}
