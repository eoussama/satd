import type { TNullable } from "@eoussama/core";
import type { IPieceShape, TOwnField, TPieceSetting, TPieceValue, TPieceValues } from "@satd/model";

import { EOwnField, EPieceSetting, EPieceText, EPieceValue, findPieceSetting, isTextFont, PIECE_SETTINGS } from "@satd/model";
import { layPiece } from "./lay.helper.ts";



/**
 * @description
 * The part that is the first dot of a ring, which is as large as all others
 */
const FIRST_DOT = "radial_step_1";

/**
 * @description
 * Which settings the fields of a part are given by
 */
export type TPartSettings = Readonly<Partial<Record<TOwnField, TPieceSetting>>>;

/**
 * @description
 * Tell which of the parts of something ready-made take what it is set to as it is, and in which field: its colors, and its text.
 * What is worked out of two of them, as the color of a strip between two others, is of neither, and so is not told.
 *
 * @param shape - What it is laid out from
 * @returns The settings, by the name of each part that has any
 */
export function readPartSettings(shape: IPieceShape): ReadonlyMap<string, TPartSettings> {
  const colors = PIECE_SETTINGS[shape.kind].filter(({ kind }) => kind === EPieceValue.COLOR);
  // Each color is said to follow one that is called what the setting is, and the parts that take it say so then.
  const told = layPiece({ ...shape, named: Object.fromEntries(colors.map(({ key }) => [key, { palette: "", color: key }])) });
  const settings = new Map<string, TPartSettings>();

  for (const { font, id, named } of told) {
    const color = colors.find(({ key }) => key === named?.color?.color)?.key;
    const found = { ...color === undefined ? null : { [EOwnField.COLOR]: color }, ...isTextFont(font) ? { [EOwnField.TEXT]: EPieceSetting.TEXT } : null };

    if (Object.keys(found).length > 0) {
      settings.set(id, found);
    }
  }

  return settings;
}

/**
 * @description
 * How much of the height of its picture a disc has, which is in the middle of that
 */
const DISC_PART = 2 / 3;

/**
 * @description
 * Tell how thick the dots of a ring are at most, whatever it is set to: with more than that no gap would stay between them
 *
 * @param shape - What it is laid out from
 * @returns The thickness, in canvas units, or null for a ring without gaps, and for what has no dots
 */
export function getMostThickness(shape: IPieceShape): TNullable<number> {
  const { kind, values } = shape;
  const setting = findPieceSetting(kind, EPieceSetting.THICKNESS);

  if (setting?.kind !== EPieceValue.NUMBER || typeof values[EPieceSetting.DOTS] !== "number") {
    return null;
  }

  const dot = layPiece({ ...shape, values: { ...values, [EPieceSetting.THICKNESS]: setting.most } }).find(({ id }) => id === FIRST_DOT);

  return dot === undefined ? null : dot.textSize.y * DISC_PART;
}

/**
 * @description
 * What a ring says that says how full it is, and what a text looks like that nobody made up
 */
const PERCENT = /^[\d.]+%$/;

/**
 * @description
 * Set something ready-made to another value
 *
 * @param shape - What it is laid out from
 * @param key - The setting
 * @param value - The value
 * @returns What it is set to then. One that said how full it is says its own text from the moment it is given one. Where it is only told to have one of its own,
 * that is the one it had before, or else what it says now.
 */
export function withPieceValue(shape: Pick<IPieceShape, "values">, key: TPieceSetting, value: TPieceValue): TPieceValues {
  const { values } = shape;
  const said = values[EPieceSetting.TEXT_KIND];

  if (key === EPieceSetting.TEXT && said !== undefined) {
    return { ...values, [key]: value, [EPieceSetting.TEXT_KIND]: EPieceText.OWN };
  }

  return key === EPieceSetting.TEXT_KIND && value === EPieceText.OWN && said !== value && PERCENT.test(String(values[EPieceSetting.TEXT]))
    ? { ...values, [key]: value, [EPieceSetting.TEXT]: `${values[EPieceSetting.FULL]}%` }
    : { ...values, [key]: value };
}

/**
 * @description
 * Put parts in the order their numbers say, as the steps of a ring are counted, whose first is drawn last. The names that are free are given to them in that order,
 * so that the second ring of a script goes on from where the first ends, and not backward.
 *
 * @param parts - The parts
 * @param toId - Tells what each is called as a part
 * @returns The parts, those without a number first and as they were
 */
export function countParts<T>(parts: ReadonlyArray<T>, toId: (part: T) => string): Array<T> {
  const toNumber = (part: T): number => Number(/\d+$/.exec(toId(part))?.[0] ?? 0);

  return parts.toSorted((first, second) => toNumber(first) - toNumber(second));
}
