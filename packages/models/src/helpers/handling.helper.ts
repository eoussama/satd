import type { TNullable } from "@eoussama/core";

import type { IHandlingFile, ILineProblem, IVehicleHandling, THandlingLine } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { MAX_LINE_LENGTH } from "../consts/index.ts";
import { cleanLine, readLines, scanValues } from "./line.helper.ts";



/**
 * @description
 * What a line starts with when it is not the line of a vehicle: a comment, or a line of one of the four other tables,
 * which are for bikes, for what flies, for boats and for how a vehicle is entered
 */
const OTHER_LINES = ";!$%^";

/**
 * @description
 * Where each value a preview needs is in a line, counted from the name as 0
 */
const PLACES: Readonly<Record<keyof IVehicleHandling, number>> = {
  suspensionForce: 21,
  suspensionUpperLimit: 24,
  suspensionLowerLimit: 25,
  modelFlags: 31,
  handlingFlags: 32,
};

/**
 * @description
 * What the game has for a vehicle before it reads a line for it
 */
const NO_HANDLING: IVehicleHandling = { suspensionForce: 0, suspensionUpperLimit: 0, suspensionLowerLimit: 0, modelFlags: 0, handlingFlags: 0 };

/**
 * @description
 * Read a value the way the game reads a float of the file: the number the word starts with, or 0 when it starts with none
 *
 * @param word - The word at the place of the value, or nothing when the line stops before it
 * @returns The value, or null when the line stops before it
 */
function toFloat(word: string | undefined): TNullable<number> {
  return isNil(word) ? null : Number(scanValues(word, "f")[0] ?? 0);
}

/**
 * @description
 * Read a value the way the game reads flags of the file: the hexadecimal number the word starts with
 *
 * @param word - The word at the place of the flags, or nothing when the line stops before them
 * @returns The flags, or null when the line stops before them or the word starts with no hexadecimal number
 */
function toFlags(word: string | undefined): TNullable<number> {
  const [value] = scanValues(word ?? "", "x");

  return isNil(value) ? null : Number(value);
}

/**
 * @description
 * Read the game's handling file, data/handling.cfg, as far as a preview needs it: the lines of the vehicles.
 * The file is read the way the game reads it. A line that starts with a semicolon is a comment, one that starts
 * with one of four other characters belongs to another table, and the words of any other are taken by their places.
 * A comma parts two words like a space or a tab does. An empty line is skipped, where the game would crash.
 * The line ;the end is a comment like any other: the game stops at it only where no line break follows it, which is
 * at the end of the file.
 * A line that stops before the last of the values a preview needs gives a problem, and the values it does have.
 *
 * @param bytes - The bytes of the file
 * @returns The lines of the vehicles in order, and what is wrong with lines of the file
 */
export function parseHandlingFile(bytes: Uint8Array): IHandlingFile {
  const lines: Array<THandlingLine> = [];
  const problems: Array<ILineProblem> = [];
  const last = PLACES.handlingFlags + 1;

  for (const { number, text } of readLines(bytes, MAX_LINE_LENGTH)) {
    const line = cleanLine(text);
    const words = line.split(" ").filter(word => word !== "");
    const [name] = words;

    if (isNil(name) || OTHER_LINES.includes(line.charAt(0))) {
      continue;
    }

    lines.push({
      name,
      suspensionForce: toFloat(words[PLACES.suspensionForce]),
      suspensionUpperLimit: toFloat(words[PLACES.suspensionUpperLimit]),
      suspensionLowerLimit: toFloat(words[PLACES.suspensionLowerLimit]),
      modelFlags: toFlags(words[PLACES.modelFlags]),
      handlingFlags: toFlags(words[PLACES.handlingFlags]),
    });

    if (words.length < last) {
      problems.push({ line: number, message: `A line of a vehicle holds ${last} values at the least up to its handling flags, and this one holds ${words.length}` });
    }
  }

  return { lines, problems };
}

/**
 * @description
 * Find what the handling file gives a vehicle by its handling name, the way the game does.
 * The game knows a line by the name of a vehicle its first word starts with, with regard to case.
 * A vehicle with several lines has the values of the last, and for what that one stops before those of the line
 * before it. What no line gives is 0, which is what the game starts from.
 *
 * @param file - The handling file
 * @param name - The handling name, which the definition of the vehicle gives
 * @returns The values, or null when the file has no line for the vehicle
 */
export function findHandling(file: IHandlingFile, name: string): TNullable<IVehicleHandling> {
  const lines = file.lines.filter(line => line.name.startsWith(name));

  if (name === "" || lines.length === 0) {
    return null;
  }

  return lines.reduce<IVehicleHandling>((values, line) => ({
    suspensionForce: line.suspensionForce ?? values.suspensionForce,
    suspensionUpperLimit: line.suspensionUpperLimit ?? values.suspensionUpperLimit,
    suspensionLowerLimit: line.suspensionLowerLimit ?? values.suspensionLowerLimit,
    modelFlags: line.modelFlags ?? values.modelFlags,
    handlingFlags: line.handlingFlags ?? values.handlingFlags,
  }), NO_HANDLING);
}
