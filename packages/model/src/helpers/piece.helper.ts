import type { TNullable } from "@eoussama/core";

import type { TPieceKind, TPieceSetting } from "../enums/index.ts";
import type { INamedColor, IPieceShape, TPieceSettingInfo, TPieceValue, TPieceValues } from "../types/index.ts";

import { PIECE_SETTINGS } from "../consts/index.ts";
import { EPieceSetting, EPieceText, EPieceValue } from "../enums/index.ts";
import { isSameNamed } from "./palette.helper.ts";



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
 * Check if something ready-made shows anything of one of its settings as it is set: a ring that says how full it is has no text of its own,
 * and one that says nothing no color for that
 *
 * @param values - What it is set to
 * @param key - The setting
 * @returns True if it does, false otherwise
 */
export function isPieceSettingUsed(values: TPieceValues, key: TPieceSetting): boolean {
  const said = values[EPieceSetting.TEXT_KIND];

  return key === EPieceSetting.TEXT ? said === undefined || said === EPieceText.OWN : key !== EPieceSetting.TEXT_COLOR || said !== EPieceText.NONE;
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

/**
 * @description
 * Have a color something ready-made is set to follow one of a palette, or nothing. The number stays as it is until the document it is in is settled, which brings it to that.
 *
 * @param piece - What it is laid out from
 * @param key - Which of its settings is the color. One it does not have changes nothing.
 * @param named - What it is to follow, or undefined for nothing
 * @returns The same with that, which is the very one it was where it follows that already
 */
export function withNamedSetting<T extends Pick<IPieceShape, "kind" | "named">>(piece: T, key: TPieceSetting, named: INamedColor | undefined): T {
  if (isSameNamed(piece.named?.[key], named) || findPieceSetting(piece.kind, key) === null) {
    return piece;
  }

  const { named: known = {}, ...free } = piece;
  const links = PIECE_SETTINGS[piece.kind].flatMap(({ key: other }) => {
    const link = other === key ? named : known[other];

    return link === undefined ? [] : [[other, link] as const];
  });

  return { ...free, ...links.length === 0 ? null : { named: Object.fromEntries(links) } } as T;
}
