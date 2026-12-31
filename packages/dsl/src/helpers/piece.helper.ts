import type { TNullable } from "@eoussama/core";
import type { IPiece, TPieceSetting, TPieceSettingInfo } from "@satd/model";

import type { TSheetProperty } from "../enums/index.ts";
import type { TSheetScalar } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { createPieceValues, EPieceKind, EPieceValue, isPieceValue, PIECE_SETTINGS, PIECE_VERSION, toFloat32 } from "@satd/model";

import { ESheetProperty, ESheetValueKind } from "../enums/index.ts";
import { formatSheetColor } from "./color.helper.ts";
import { findNearestName } from "./name.helper.ts";
import { formatSheetNumber } from "./number.helper.ts";
import { formatSheetParts, parseSheetParts } from "./parts.helper.ts";
import { formatSheetText } from "./text.helper.ts";



/*
 * What comes ready-made is written as any group is, with a few lines on top that say what it is laid out from.
 * See "What comes ready-made" in docs/dsl.md.
 */

/**
 * @description
 * What can be set on anything that comes ready-made. A setting that several kinds have is there once for each, and can take more on one than on another.
 */
const SETTINGS: ReadonlyArray<TPieceSettingInfo> = Object.values(PIECE_SETTINGS).flat();

/**
 * @description
 * Find a setting by the name a sheet writes it under
 *
 * @param name - The name
 * @returns The setting, as each kind has it that does
 */
function findSettings(name: TSheetScalar): ReadonlyArray<TPieceSettingInfo> {
  return SETTINGS.filter(({ key }) => key === name);
}

/**
 * @description
 * Say what a setting takes, for a message
 *
 * @param settings - The setting, as each kind has it that does
 * @returns What it takes
 */
function describeSetting(settings: ReadonlyArray<TPieceSettingInfo>): string {
  const [first] = settings;

  switch (first?.kind) {
    case EPieceValue.COLOR:
      return "a color, written #RRGGBB or #RRGGBBAA";

    case EPieceValue.NUMBER: {
      const numbers = settings.flatMap(setting => setting.kind === EPieceValue.NUMBER ? [setting] : []);

      return `${first.isWhole ? "a whole number" : "a number"} from ${Math.min(...numbers.map(({ least }) => least))} to ${Math.max(...numbers.map(({ most }) => most))}`;
    }

    case EPieceValue.CHOICE: {
      const choices = [...new Set(settings.flatMap(setting => setting.kind === EPieceValue.CHOICE ? setting.choices : []))].map(choice => typeof choice === "number" ? String(choice) : `"${choice}"`);

      return choices.length === 1 ? choices.join("") : `${choices.slice(0, -1).join(", ")} or ${choices.at(-1) ?? ""}`;
    }

    default:
      return "a text between double quotes";
  }
}

/**
 * @description
 * Read the name of a setting
 *
 * @param name - The name as written
 * @returns Null when there is such a setting, or else what to say of the name
 */
export function explainSheetSetting(name: TSheetScalar): TNullable<string> {
  if (findSettings(name).length > 0) {
    return null;
  }

  const nearest = findNearestName(String(name), [...new Set(SETTINGS.map(({ key }) => key))]);

  return `Nothing ready-made has a setting called "${name}".${isNil(nearest) ? "" : ` Did you mean "${nearest}"?`}`;
}

/**
 * @description
 * Read what a setting is set to
 *
 * @param name - The name of the setting
 * @param value - The value as written
 * @param kind - What kind of value it is written as
 * @returns Null when the setting takes it, or else what to say of it
 */
export function explainSheetSettingValue(name: string, value: TSheetScalar, kind: string): TNullable<string> {
  const settings = findSettings(name);
  // A color is a number too, and is told from one by how it is written.
  const isMeant = settings.some(setting => (setting.kind === EPieceValue.COLOR) === (kind === ESheetValueKind.COLOR) && isPieceValue(setting, value));

  return isMeant || settings.length === 0 ? null : `"${name}" takes ${describeSetting(settings)}.`;
}

/**
 * @description
 * Write what something ready-made is set to
 *
 * @param values - The name of each setting, and what it is set to after it
 * @returns The values as a sheet has them
 */
export function formatSheetSettings(values: ReadonlyArray<TSheetScalar>): string {
  return values.map((value, index) => {
    const isColor = index % 2 === 1 && findSettings(values[index - 1] ?? "")[0]?.kind === EPieceValue.COLOR;

    return typeof value !== "number" ? formatSheetText(String(value)) : isColor ? formatSheetColor(value) : formatSheetNumber(value);
  }).join(" ");
}

/**
 * @description
 * Lay out what a group says it is of what comes ready-made, the way a sheet writes it
 *
 * @param piece - What it is
 * @returns The values of each property. What was taken out of it is left out where nothing was, and so is that its parts were put in another order where they were not.
 */
export function getSheetPieceFields(piece: IPiece): ReadonlyArray<readonly [property: TSheetProperty, values: ReadonlyArray<TSheetScalar>]> {
  const { isArranged, kind, place, screen, size, values, version, without } = piece;

  return [
    [ESheetProperty.PIECE, [kind, version]],
    [ESheetProperty.PIECE_PLACE, [place.x, place.y, size.x, size.y]],
    [ESheetProperty.PIECE_SCREEN, [screen.width, screen.height]],
    [ESheetProperty.PIECE_SETTINGS, PIECE_SETTINGS[kind].flatMap(({ initial, key }) => [key, values[key] ?? initial])],
    ...without.length === 0 ? [] : [[ESheetProperty.PIECE_WITHOUT, [formatSheetParts(without)]] as const],
    ...isArranged ? [[ESheetProperty.PIECE_ARRANGED, [true]] as const] : [],
  ];
}

/**
 * @description
 * Take what a group writes of what it is of what comes ready-made
 *
 * @param read - Reads a value of a property, by its place among those the property has: nothing where none was written, or none that can be read
 * @returns What it is, or null for a plain group: one that does not say what it is, or not where and how large, or for which screen.
 * What it is not set to is what it starts with.
 */
export function readSheetPiece(read: (property: TSheetProperty, component?: number) => TNullable<TSheetScalar>): TNullable<IPiece> {
  const kind = Object.values(EPieceKind).find(known => known === read(ESheetProperty.PIECE, 0));
  const version = Number(read(ESheetProperty.PIECE, 1) ?? 0);
  const [x, y, width, height] = [0, 1, 2, 3].map(component => toFloat32(Number(read(ESheetProperty.PIECE_PLACE, component) ?? 0)));
  const [across, down] = [0, 1].map(component => Number(read(ESheetProperty.PIECE_SCREEN, component) ?? 0));
  const isCount = (count: number | undefined): count is number => count !== undefined && Number.isInteger(count) && count > 0;

  if (kind === undefined || !isCount(version) || version > PIECE_VERSION || !isCount(across) || !isCount(down) || width === undefined || height === undefined || width <= 0 || height <= 0) {
    return null;
  }

  const said: Partial<Record<TPieceSetting, number | string>> = {};

  for (let place = 0; ; place += 2) {
    const name = read(ESheetProperty.PIECE_SETTINGS, place);
    const value = read(ESheetProperty.PIECE_SETTINGS, place + 1);

    if (isNil(name) && isNil(value) && isNil(read(ESheetProperty.PIECE_SETTINGS, place + 2)) && isNil(read(ESheetProperty.PIECE_SETTINGS, place + 3))) {
      break;
    }

    const setting = PIECE_SETTINGS[kind].find(({ key }) => key === name);

    // One of another kind, or a value only that takes, says nothing here.
    if (setting !== undefined && !isNil(value) && isPieceValue(setting, value)) {
      said[setting.key] = value;
    }
  }

  return {
    kind,
    version,
    place: { x: x ?? 0, y: y ?? 0 },
    size: { x: width, y: height },
    screen: { width: across, height: down },
    values: createPieceValues(kind, said),
    without: parseSheetParts(String(read(ESheetProperty.PIECE_WITHOUT) ?? "")),
    isArranged: read(ESheetProperty.PIECE_ARRANGED) === true,
  };
}
