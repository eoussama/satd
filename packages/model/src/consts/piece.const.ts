import type { TPieceKind, TPieceSetting } from "../enums/index.ts";
import type { IPieceChoiceSetting, IPieceColorSetting, IPieceNumberSetting, IPieceTextSetting, TPieceSettingInfo, TPieceValue } from "../types/index.ts";

import { EPieceDirection, EPieceKind, EPieceSetting, EPieceText, EPieceValue } from "../enums/index.ts";



/**
 * @description
 * The version of the recipes that what is made now is made with. Every one from the first to this can be read.
 */
export const PIECE_VERSION = 1;

/**
 * @description
 * What the setting for the dots of a radial progress says for a ring without any gaps
 */
export const SMOOTH_DOTS = "smooth";

/**
 * @description
 * What there is to choose from for the dots of a radial progress, from a few to a ring without any gaps
 */
export const DOT_STOPS: ReadonlyArray<TPieceValue> = [8, 12, 16, 20, 24, 32, 40, SMOOTH_DOTS];

/**
 * @description
 * Describe a setting that is a color
 *
 * @param key - What a file and the text call it
 * @param initial - What it starts as
 * @returns The setting
 */
function toColor(key: TPieceSetting, initial: number): IPieceColorSetting {
  return { key, kind: EPieceValue.COLOR, initial };
}

/**
 * @description
 * Describe a setting that is a text
 *
 * @param key - What a file and the text call it
 * @param initial - What it starts as
 * @returns The setting
 */
function toText(key: TPieceSetting, initial: string): IPieceTextSetting {
  return { key, kind: EPieceValue.TEXT, initial };
}

/**
 * @description
 * Describe a setting that is a number
 *
 * @param key - What a file and the text call it
 * @param initial - What it starts as
 * @param range - The least and the most it can be, how far one step goes, 1 unless given, and whether it is a count, which it is not unless given
 * @returns The setting
 */
function toNumber(key: TPieceSetting, initial: number, range: readonly [least: number, most: number, step?: number, isWhole?: boolean]): IPieceNumberSetting {
  const [least, most, step = 1, isWhole = false] = range;

  return { key, kind: EPieceValue.NUMBER, initial, least, most, step, isWhole };
}

/**
 * @description
 * Describe a setting that is one of a few values
 *
 * @param key - What a file and the text call it
 * @param initial - What it starts as
 * @param choices - What there is to choose from
 * @returns The setting
 */
function toChoice(key: TPieceSetting, initial: TPieceValue, choices: ReadonlyArray<TPieceValue>): IPieceChoiceSetting {
  return { key, kind: EPieceValue.CHOICE, initial, choices };
}

/**
 * @description
 * What can be set on each kind of what comes ready-made, in the order it is offered. A file that says less of one is read with what it starts as.
 */
export const PIECE_SETTINGS: Readonly<Record<TPieceKind, ReadonlyArray<TPieceSettingInfo>>> = {
  [EPieceKind.PANEL]: [
    toColor(EPieceSetting.COLOR, 0x1B2533FF),
    toNumber(EPieceSetting.CORNER, 8, [0, 224]),
  ],
  [EPieceKind.BUTTON]: [
    toText(EPieceSetting.TEXT, "Button"),
    toColor(EPieceSetting.TEXT_COLOR, 0xFFFFFFFF),
    toColor(EPieceSetting.COLOR, 0x2F7DEBFF),
    toNumber(EPieceSetting.CORNER, 6, [0, 224]),
  ],
  [EPieceKind.FRAME]: [
    toColor(EPieceSetting.COLOR, 0xFFFFFFFF),
    toNumber(EPieceSetting.THICKNESS, 1, [0.5, 50, 0.5]),
  ],
  [EPieceKind.GRADIENT]: [
    toColor(EPieceSetting.FROM, 0x2B3B52FF),
    toColor(EPieceSetting.TO, 0x121A26FF),
    toChoice(EPieceSetting.DIRECTION, EPieceDirection.DOWN, [EPieceDirection.ACROSS, EPieceDirection.DOWN]),
    toNumber(EPieceSetting.STEPS, 12, [2, 32, 1, true]),
  ],
  [EPieceKind.BAR]: [
    toNumber(EPieceSetting.FULL, 60, [0, 100]),
    toColor(EPieceSetting.COLOR, 0x4CC38AFF),
    toColor(EPieceSetting.BACKGROUND, 0x101820FF),
    toNumber(EPieceSetting.BORDER, 1, [0, 50, 0.5]),
    toChoice(EPieceSetting.DIRECTION, EPieceDirection.ACROSS, [EPieceDirection.ACROSS, EPieceDirection.UP]),
  ],
  [EPieceKind.RADIAL]: [
    toNumber(EPieceSetting.FULL, 60, [0, 100]),
    toChoice(EPieceSetting.DOTS, 24, DOT_STOPS),
    toNumber(EPieceSetting.THICKNESS, 8, [1, 224]),
    toColor(EPieceSetting.COLOR, 0x4CC38AFF),
    toColor(EPieceSetting.BACKGROUND, 0x2A3440FF),
    toColor(EPieceSetting.MIDDLE, 0x101820FF),
    toChoice(EPieceSetting.TEXT_KIND, EPieceText.PERCENT, [EPieceText.PERCENT, EPieceText.OWN, EPieceText.NONE]),
    toText(EPieceSetting.TEXT, "60%"),
    toColor(EPieceSetting.TEXT_COLOR, 0xFFFFFFFF),
  ],
  [EPieceKind.WINDOW]: [
    toText(EPieceSetting.TEXT, "Window"),
    toColor(EPieceSetting.TEXT_COLOR, 0xFFFFFFFF),
    toColor(EPieceSetting.BAR_COLOR, 0x2B3B52FF),
    toNumber(EPieceSetting.BAR_HEIGHT, 20, [4, 200]),
    toColor(EPieceSetting.COLOR, 0x16202CFF),
    toNumber(EPieceSetting.CORNER, 8, [0, 224]),
  ],
};
