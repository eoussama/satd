import type { TNullable } from "@eoussama/core";
import type { IGroup, IPiece, ITextDraw, TPieceSetting, TScope } from "@satd/model";

import type { IPawnExportOptions, IPawnPart, IPawnRing } from "../types/index.ts";

import { EOwnField, EPieceDirection, EPieceKind, EPieceSetting, formatDecimalColor, formatHexColor, readHolders } from "@satd/model";
import { layPiece, readPartSettings } from "@satd/piece";

import { RING_COLORS } from "../consts/index.ts";
import { EColorStyle } from "../enums/index.ts";
import { formatFloat } from "./float.helper.ts";



/*
 * What a script has to know of what comes ready-made to go on with it: how wide a bar is when it is full, and which steps of a ring are lit.
 */

/**
 * @description
 * How the numbers and the colors are written that are said, and what gives a color it is set to by its name, or null for one that goes by none
 */
export type TWrittenAs = Partial<Pick<IPawnExportOptions, "colorStyle" | "decimals" | "floatStyle">> & {
  readonly nameColor?: (group: string, setting: TPieceSetting) => TNullable<string>;
};

/**
 * @description
 * A group that is something ready-made
 */
type TPieceGroup = Pick<IGroup, "id"> & Required<Pick<IGroup, "piece">>;

/**
 * @description
 * What the steps of a ring are called as parts of it, each with its number from 1 on
 */
const STEP = /^radial_step_(\d+)$/;

/**
 * @description
 * What an array of steps is called whose TextDraws have no name in common
 */
const STEPS = "radial_step";

/**
 * @description
 * What the fill of a bar is called as a part of it
 */
const FILL = "bar_fill";

/**
 * @description
 * Tell the place of a step among those of its ring
 *
 * @param part - Which part of the ring it is
 * @returns The place, from 0 on, or null for a part that is no step
 */
function toPlace(part: string | undefined): TNullable<number> {
  const [, number] = STEP.exec(part ?? "") ?? [];

  return number === undefined ? null : Number(number) - 1;
}

/**
 * @description
 * Tell how many steps a ring is made of, and how many of them are lit
 *
 * @param piece - What its group says
 * @returns The two numbers
 */
function countSteps(piece: IPiece): readonly [all: number, lit: number] {
  const steps = Array.from(readPartSettings(piece)).filter(([part]) => toPlace(part) !== null);

  return [steps.length, steps.filter(([, { color }]) => color === EPieceSetting.COLOR).length];
}

/**
 * @description
 * Find the rings among some TextDraws whose steps are kept in an array: a script goes through them by their number.
 * The steps of one ring are all for the server or all for each player. One where that is not so is kept as any other TextDraws are.
 *
 * @param textdraws - The TextDraws that are written
 * @param groups - The groups they are in
 * @returns Each ring, with the place of each of its steps
 */
export function findRings(textdraws: ReadonlyArray<ITextDraw>, groups: ReadonlyArray<IGroup>): Array<IPawnRing> {
  const rings = groups.flatMap(({ id, piece }) => piece?.kind === EPieceKind.RADIAL ? [{ id, piece }] : []);
  const holders = rings.length === 0 ? new Map<string, string>() : readHolders(groups);

  return rings.flatMap(({ id, piece }): Array<IPawnRing> => {
    const steps = textdraws.flatMap((textdraw) => {
      const place = textdraw.group === null || holders.get(textdraw.group) !== id ? null : toPlace(textdraw.part);

      return place === null ? [] : [{ textdraw, place }];
    });

    // One that was locked as the ring was given fewer stays where it was, beyond those there are now.
    const length = Math.max(countSteps(piece)[0], ...steps.map(({ place }) => place + 1));
    const scopes = new Set<TScope>(steps.map(({ textdraw }) => textdraw.scope));
    const [scope, ...others] = scopes;
    const [stem, ...stems] = new Set(steps.map(({ textdraw }) => textdraw.name.replace(/_?\d+$/, "")));

    return scope === undefined || others.length > 0
      ? []
      : [{ group: id, name: stem === undefined || stem === "" || stems.length > 0 ? STEPS : stem, scope, length, places: new Map(steps.map(({ place, textdraw }) => [textdraw.id, place])) }];
  });
}

/**
 * @description
 * Say of a bar how large its fill is when it is full, which is what a script that fills it goes by
 *
 * @param piece - What its group says
 * @param fill - The fill as the code has it, or nothing where it is not written
 * @param options - How the numbers are written
 * @returns The sentence, or nothing where the fill was given a place or a size of its own, which nothing tells anything of
 */
function describeBar(piece: IPiece, fill: IPawnPart | undefined, options: TWrittenAs): ReadonlyArray<string> {
  const { values } = piece;
  const full = layPiece({ ...piece, values: { ...values, [EPieceSetting.FULL]: 100 } }).find(({ id }) => id === FILL);
  const isByHand = [EOwnField.POSITION, EOwnField.TEXT_SIZE].some(field => fill?.textdraw.own?.includes(field) === true);
  const isUp = values[EPieceSetting.DIRECTION] === EPieceDirection.UP;

  return fill === undefined || full === undefined || isByHand
    ? []
    : [`${fill.handle} is ${formatFloat(isUp ? full.textSize.y : full.textSize.x, options.floatStyle, options.decimals)} ${isUp ? "high when it is full, and grows from the bottom" : "wide when it is full"}`];
}

/**
 * @description
 * Say of a ring what color its steps have, by their number, which is what a script that fills it goes by
 *
 * @param group - Its group
 * @param group.id - The id of that
 * @param group.piece - What it says
 * @param steps - The steps as the code has them
 * @param options - How the colors are written
 * @returns The sentence, or nothing where the steps are in no array by their numbers
 */
function describeRing({ id, piece }: TPieceGroup, steps: ReadonlyArray<IPawnPart>, options: TWrittenAs): ReadonlyArray<string> {
  const [lit, unlit] = RING_COLORS.map((key) => {
    const color = Number(piece.values[key]);

    return options.nameColor?.(id, key) ?? (options.colorStyle === EColorStyle.DECIMAL ? formatDecimalColor(color) : formatHexColor(color));
  });
  // A place of an array is only what the comment says where each step has the one of its number, and not one that was free in an array of the script.
  const arrays = new Set(steps.map(({ handle, textdraw }) => {
    const [, name, place] = /^(.*)\[(\d+)\]$/.exec(handle) ?? [];

    return Number(place) === toPlace(textdraw.part) ? name : undefined;
  }));
  const [array] = arrays;

  return array === undefined || arrays.size > 1
    ? []
    : [`${array}[i] is ${lit} while i is below ${countSteps(piece)[1]}, and ${unlit} from there on`];
}

/**
 * @description
 * Say of something ready-made what a script has to know to go on with it: of a bar how full it is and how large its fill is when it is full, and of a ring
 * how many of its steps are lit and which. Of anything else there is nothing to know.
 *
 * @param group - Its group
 * @param parts - What of it is written, as the code has it
 * @param options - How numbers and colors are written
 * @returns What goes on after its name, and what stands on the line after that, or null where there is nothing to say
 */
export function describePiece(group: TPieceGroup, parts: ReadonlyArray<IPawnPart>, options: TWrittenAs): TNullable<readonly [lead: string, lines: ReadonlyArray<string>]> {
  const { piece } = group;
  const full = `${piece.values[EPieceSetting.FULL]}% full`;

  if (piece.kind === EPieceKind.BAR) {
    const [said] = describeBar(piece, parts.find(({ textdraw }) => textdraw.part === FILL), options);

    return [said === undefined ? full : `${full}. ${said}`, []];
  }

  if (piece.kind === EPieceKind.RADIAL) {
    const [all, lit] = countSteps(piece);

    return [`${full}: ${lit} of its ${all} steps are lit`, describeRing(group, parts.filter(({ textdraw }) => toPlace(textdraw.part) !== null), options)];
  }

  return null;
}
