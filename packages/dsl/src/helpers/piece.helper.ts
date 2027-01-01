import type { TNullable } from "@eoussama/core";
import type { IPiece, TPieceSetting, TPieceSettingInfo, TPieceValueKind, TSettingLinks } from "@satd/model";

import type { TSheetProperty } from "../enums/index.ts";
import type { ISheetChange, ISheetDeclaration, ISheetOrigin, ISheetValue, TSheetScalar } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { listWords, t } from "@satd/language";
import { createPieceValues, EPieceKind, EPieceValue, isPieceValue, isSameNamed, PIECE_SETTINGS, PIECE_VERSION, toFloat32, withNamedSetting } from "@satd/model";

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
 * Check if a setting is a color, which can follow one of a palette
 *
 * @param name - The name a sheet writes it under
 * @returns True if it is, false otherwise, as where there is no such setting
 */
export function isColorSetting(name: TNullable<TSheetScalar>): boolean {
  return name !== null && findSettings(name)[0]?.kind === EPieceValue.COLOR;
}

/**
 * @description
 * Tell what kind of value a setting of what is ready-made takes
 *
 * @param name - The name a sheet writes it under
 * @returns The kind, or null where there is no such setting
 */
export function getSheetSettingKind(name: string): TNullable<TPieceValueKind> {
  return findSettings(name)[0]?.kind ?? null;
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
      return t("dsl.aColorWrittenRrggbbOrRrggbbaa");

    case EPieceValue.NUMBER: {
      const numbers = settings.flatMap(setting => setting.kind === EPieceValue.NUMBER ? [setting] : []);

      return t(first.isWhole ? "dsl.aWholeNumberFromTo" : "dsl.aNumberFromTo", { least: Math.min(...numbers.map(({ least }) => least)), most: Math.max(...numbers.map(({ most }) => most)) });
    }

    case EPieceValue.CHOICE: {
      const choices = [...new Set(settings.flatMap(setting => setting.kind === EPieceValue.CHOICE ? setting.choices : []))].map(choice => typeof choice === "number" ? String(choice) : `"${choice}"`);

      return listWords(choices, "or");
    }

    default:
      return t("dsl.aTextBetweenDoubleQuotes");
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

  return isNil(nearest) ? t("dsl.nothingReadyMadeHasASetting", { name: String(name) }) : t("dsl.nothingReadyMadeHasASettingNearest", { name: String(name), nearest });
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

  return isMeant || settings.length === 0 ? null : t("dsl.nameTakesSettings", { name, settings: describeSetting(settings) });
}

/**
 * @description
 * Write what something ready-made is set to
 *
 * @param values - The name of each setting, and what it is set to after it
 * @param followed - How each is written that follows a color of a palette or takes a setting of a prefab, by its name. None does unless given.
 * @returns The values as a sheet has them
 */
export function formatSheetSettings(values: ReadonlyArray<TSheetScalar>, followed: ReadonlyMap<string, string> = new Map()): string {
  return values.map((value, index) => {
    const name = index % 2 === 1 ? values[index - 1] ?? null : null;

    return name === null ? formatSheetText(String(value)) : followed.get(String(name)) ?? formatSetting(name, value);
  }).join(" ");
}

/**
 * @description
 * Write what a setting is set to
 *
 * @param name - The name of the setting
 * @param value - The value
 * @returns The value as a sheet has it
 */
function formatSetting(name: TSheetScalar, value: TSheetScalar): string {
  return typeof value !== "number" ? formatSheetText(String(value)) : isColorSetting(name) ? formatSheetColor(value) : formatSheetNumber(value);
}

/**
 * @description
 * A setting as it stands in a sheet
 */
interface IWrittenSetting {

  /**
   * @description
   * Its name
   */
  readonly name: string;

  /**
   * @description
   * What it is set to
   */
  readonly value: ISheetValue;

  /**
   * @description
   * Where that ends, with the alpha of its own behind a color of a palette
   */
  readonly end: number;
}

/**
 * @description
 * Take the settings of a line apart, each once
 *
 * @param declaration - The line
 * @returns The settings, or null where the line says one twice, or something in it cannot be read
 */
function listSettings(declaration: ISheetDeclaration): TNullable<ReadonlyArray<IWrittenSetting>> {
  const { values } = declaration;
  const settings: Array<IWrittenSetting> = [];

  for (let place = 0; place < values.length; place += 2) {
    const [name, value, alpha] = values.slice(place);

    if (isNil(name?.value) || isNil(value?.value) || settings.some(setting => setting.name === name.value)) {
      return null;
    }

    // That of a setting of a prefab stands where the setting is defined.
    const isOwn = value.named?.alpha !== undefined && value.setting === undefined;

    settings.push({ name: String(name.value), value, end: isOwn ? alpha?.end ?? value.end : value.end });
    place += isOwn ? 1 : 0;
  }

  return settings;
}

/**
 * @description
 * Work out what to replace in the line that says what something ready-made is set to for it to say something else, with whatever it says already as it is written there
 *
 * @param source - The text of the sheet
 * @param declaration - The line
 * @param piece - What it is to say
 * @param followed - How each is written that follows a color of a palette or takes a setting of a prefab, by its name
 * @returns What to replace, or null where all of the line is to be written anew: something in it cannot be read, or is no setting of the kind
 */
export function writeSheetSettings(source: string, declaration: ISheetDeclaration, piece: IPiece, followed: ReadonlyMap<string, string>): TNullable<Array<ISheetChange>> {
  const settings = listSettings(declaration);
  const known = PIECE_SETTINGS[piece.kind];

  if (settings === null || settings.some(({ name }) => known.every(({ key }) => key !== name))) {
    return null;
  }

  const changes: Array<ISheetChange> = [];
  const added: Array<string> = [];

  for (const { initial, key } of known) {
    const value = piece.values[key] ?? initial;
    const named = piece.named?.[key];
    const setting = settings.find(({ name }) => name === key);
    const written = followed.get(key) ?? formatSetting(key, value);

    if (setting === undefined && (value !== initial || named !== undefined || piece.settings?.[key] !== undefined)) {
      added.push(` ${formatSheetText(key)} ${written}`);
    }
    else if (setting !== undefined && (setting.value.value !== value || setting.value.setting !== piece.settings?.[key] || (piece.settings?.[key] === undefined && !isSameNamed(setting.value.named, named)))) {
      changes.push({ start: setting.value.start, end: setting.end, text: written });
    }
  }

  const end = declaration.values.at(-1)?.end ?? source.indexOf(":", declaration.name.end) + 1;

  return [...changes.toSorted((first, second) => first.start - second.start), ...added.length === 0 ? [] : [{ start: end, end, text: added.join("") }]];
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
 * @param followed - Where the values come from that it is set to, by the names of the settings. Each is what it is written as unless given.
 * @returns What it is, or null for a plain group: one that does not say what it is, or not where and how large, or for which screen.
 * What it is not set to is what it starts with.
 */
export function readSheetPiece(read: (property: TSheetProperty, component?: number) => TNullable<TSheetScalar>, followed: ReadonlyMap<string, ISheetOrigin> = new Map()): TNullable<IPiece> {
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

  const piece: IPiece = {
    kind,
    version,
    place: { x: x ?? 0, y: y ?? 0 },
    size: { x: width, y: height },
    screen: { width: across, height: down },
    values: createPieceValues(kind, said),
    without: parseSheetParts(String(read(ESheetProperty.PIECE_WITHOUT) ?? "")),
    isArranged: read(ESheetProperty.PIECE_ARRANGED) === true,
  };

  const taken = PIECE_SETTINGS[kind].flatMap(({ key, kind: takes }) => {
    const setting = followed.get(key)?.setting;

    return said[key] === undefined || setting === undefined || takes === EPieceValue.CHOICE ? [] : [[key, setting] as const];
  });
  const colored = PIECE_SETTINGS[kind].reduce((next, { key }) => said[key] === undefined ? next : withNamedSetting(next, key, followed.get(key)?.named), piece);

  return taken.length === 0 ? colored : { ...colored, settings: Object.fromEntries(taken) as TSettingLinks<TPieceSetting> };
}
