import type { TNullable } from "@eoussama/core";

import type { TModelKind, TVehicleKind } from "../enums/index.ts";
import type { IDefinitionFile, IDictionaryParent, ILineProblem, IObjectDefinition, TModelDefinition } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { MAX_LINE_LENGTH } from "../consts/index.ts";
import { EModelKind, EVehicleKind } from "../enums/index.ts";
import { cleanLine, readLines, scanLine } from "./line.helper.ts";



/**
 * @description
 * The section that gives texture dictionaries their parents
 */
const PARENT_SECTION = "txdp";

/**
 * @description
 * The sections the game knows, each named by the four characters of the line that opens it.
 * The last two hold nothing a preview needs.
 */
const SECTIONS: ReadonlyArray<string> = [...Object.values(EModelKind), PARENT_SECTION, "path", "2dfx"];

/**
 * @description
 * What a line starts with when it closes a section
 */
const SECTION_END = "end";

/**
 * @description
 * What a line starts with when it is a comment
 */
const COMMENT = "#";

/**
 * @description
 * The draw distance below which the game takes an object's line for one in the older form
 */
const MIN_DRAW_DISTANCE = 4;

/**
 * @description
 * The word a definition writes in the place of an animation file when there is none
 */
const NO_ANIMATION_FILE = "null";

/**
 * @description
 * What a line of a section gives: a model, a parent of a dictionary, or nothing,
 * and what is wrong with the line when something is
 */
interface IReadLine {

  /**
   * @description
   * The model the line declares, when it declares one
   */
  readonly model?: TModelDefinition;

  /**
   * @description
   * The parent the line gives a dictionary, when it gives one
   */
  readonly parent?: IDictionaryParent;

  /**
   * @description
   * What is wrong with the line, when something is
   */
  readonly problem?: string;
}

/**
 * @description
 * Tell that a line holds fewer values than the game takes from a line of its section
 *
 * @param section - The name of the section
 * @param count - How many values a line of the section holds at the least
 * @returns What the line gives: nothing but the problem
 */
function reject(section: string, count: number): IReadLine {
  return { problem: `A line of the section ${section} holds ${count} values at the least, and this one holds fewer` };
}

/**
 * @description
 * Read the flags of an object's line in the older form, which has a count of 1 to 3 after the dictionary name,
 * then that many draw distances, then the flags
 *
 * @param text - The line, as the game looks at it
 * @param count - The count the line holds
 * @returns The flags, or null if the count is not one of the three or the line stops before its flags
 */
function readOlderFlags(text: string, count: number): TNullable<number> {
  if (count === 1) {
    return scanLine(text, "dssdfd")?.[5] ?? null;
  }

  if (count === 2) {
    return scanLine(text, "dssdffd")?.[6] ?? null;
  }

  return count === 3 ? scanLine(text, "dssdfffd")?.[7] ?? null : null;
}

/**
 * @description
 * Read the line of an object, the way the game does. It tries the form the game's files have first:
 * number, model name, dictionary name, draw distance, flags, and for an object shown during a part of the day
 * two hours. A line that does not give all of them, or whose draw distance is below 4, is read in an older form,
 * which has a count of 1 to 3 after the dictionary name, then that many draw distances, then the flags.
 * What the older form does not give keeps what the first reading made of it, as it does in the game:
 * a line that stops before its flags has the flags the first reading took, which are its draw distance as a whole number.
 *
 * @param text - The line, as the game looks at it
 * @param kind - Which of the two kinds of object the section declares
 * @returns The object, or what is wrong with a line the game would not read or would read flags of its own memory for
 */
function readObject(text: string, kind: IObjectDefinition["kind"]): IReadLine {
  const start = scanLine(text, "dssf");
  const whole = scanLine(text, kind === EModelKind.OBJECT ? "dssfd" : "dssfddd");

  if (isNil(start)) {
    return reject(kind, 4);
  }

  const [id, modelName, dictionaryName, drawDistance] = start;

  if (!isNil(whole) && drawDistance >= MIN_DRAW_DISTANCE) {
    return { model: { kind, id, modelName, dictionaryName, drawDistance, flags: whole[4] } };
  }

  const older = scanLine(text, "dssd");

  if (isNil(older)) {
    return { problem: "The game reads the line in the older form of an object's line, which has a whole number after the dictionary name, and finds none" };
  }

  const hasDistances = older[3] >= 1 && older[3] <= 3;
  const flags = readOlderFlags(text, older[3]) ?? scanLine(text, "dssfd")?.[4];
  const model = { kind, id, modelName, dictionaryName, drawDistance: (hasDistances ? scanLine(text, "dssdf")?.[4] : null) ?? drawDistance, flags: flags ?? 0 };

  return isNil(flags) ? { model, problem: "The line gives the object no flags, where the game has whatever its memory held: they are taken for 0" } : { model };
}

/**
 * @description
 * Read the line of a vehicle: number, model name, dictionary name, kind, handling name, three names a preview
 * has no use for, a frequency and flags as whole numbers, component rules in hexadecimal, then the wheel model
 * and the two wheel sizes. The game takes whatever the line gives, and stops at the first value that is not
 * what it reads there. Here a line has to give its values up to the component rules, and a kind the game knows.
 * The wheels are for a line that goes on to them.
 *
 * @param text - The line, as the game looks at it
 * @returns The vehicle, or what is wrong with the line
 */
function readVehicle(text: string): IReadLine {
  const values = scanLine(text, "dsssssssddx");
  const wheels = scanLine(text, "dsssssssddxdff");

  if (isNil(values)) {
    return reject(EModelKind.VEHICLE, 11);
  }

  const [id, modelName, dictionaryName, kindName, handlingName] = values;
  const vehicleKind: TNullable<TVehicleKind> = Object.values(EVehicleKind).find(kind => kind === kindName) ?? null;

  if (isNil(vehicleKind)) {
    return { problem: `The kind of a vehicle is one of ${Object.values(EVehicleKind).join(", ")}, and the line says ${kindName}` };
  }

  return {
    model: {
      kind: EModelKind.VEHICLE,
      id,
      modelName,
      dictionaryName,
      vehicleKind,
      handlingName,
      componentRules: values[10],
      wheels: isNil(wheels) ? null : { model: wheels[11], frontSize: wheels[12], rearSize: wheels[13] },
    },
  };
}

/**
 * @description
 * Read the line of a model that is not an object nor a vehicle, by the values the game takes from a line of its section
 *
 * @param text - The line, as the game looks at it
 * @param kind - The kind of model the section declares
 * @returns The model, or what is wrong with a line that holds fewer values than the model needs
 */
function readClumpModel(text: string, kind: typeof EModelKind.ANIMATED_CLUMP | typeof EModelKind.CLUMP | typeof EModelKind.SKIN | typeof EModelKind.WEAPON): IReadLine {
  if (kind === EModelKind.WEAPON) {
    const values = scanLine(text, "dsssdf");

    return isNil(values) ? reject(kind, 6) : { model: { kind, id: values[0], modelName: values[1], dictionaryName: values[2], drawDistance: values[5] } };
  }

  if (kind === EModelKind.ANIMATED_CLUMP) {
    const values = scanLine(text, "dsssfd");

    return isNil(values)
      ? reject(kind, 6)
      : { model: { kind, id: values[0], modelName: values[1], dictionaryName: values[2], animationFile: values[3] === NO_ANIMATION_FILE ? null : values[3], drawDistance: values[4], flags: values[5] } };
  }

  if (kind === EModelKind.SKIN) {
    const values = scanLine(text, "dsssss");

    return isNil(values) ? reject(kind, 6) : { model: { kind, id: values[0], modelName: values[1], dictionaryName: values[2], animationGroup: values[5] } };
  }

  const values = scanLine(text, "dss");

  return isNil(values) ? reject(kind, 3) : { model: { kind, id: values[0], modelName: values[1], dictionaryName: values[2] } };
}

/**
 * @description
 * Read a line of a section, by the kind of thing the section declares.
 * A section a preview has no use for gives nothing, whatever its lines hold.
 *
 * @param text - The line, as the game looks at it
 * @param section - The name of the section the line is in
 * @returns What the line gives
 */
function readSectionLine(text: string, section: string): IReadLine {
  const kind: TNullable<TModelKind> = Object.values(EModelKind).find(name => name === section) ?? null;

  if (kind === EModelKind.OBJECT || kind === EModelKind.TIMED_OBJECT) {
    return readObject(text, kind);
  }

  if (kind === EModelKind.VEHICLE) {
    return readVehicle(text);
  }

  if (!isNil(kind)) {
    return readClumpModel(text, kind);
  }

  if (section !== PARENT_SECTION) {
    return {};
  }

  const values = scanLine(text, "ss");

  return isNil(values) ? reject(section, 2) : { parent: { name: values[0], parentName: values[1] } };
}

/**
 * @description
 * Read a definition file, which says what model numbers are: the kind of each, the model file and the texture
 * dictionary it is made from, and what the game needs to know of that kind. It also gives texture dictionaries parents.
 * The file is read the way the game reads it: line by line, with commas for spaces. An empty line and a comment
 * are skipped. Outside a section, a line whose first four characters name one opens it and any other line is passed over.
 * In a section, a line that starts with end closes it, and every other line holds one thing of the section's kind.
 * A line the game could not make a model of gives a problem and nothing else, and the rest of the file is read.
 * The sections a preview has no use for are passed over.
 *
 * @param bytes - The bytes of the file
 * @returns The models and the parents the file declares, and what is wrong with lines of it
 */
export function parseDefinitionFile(bytes: Uint8Array): IDefinitionFile {
  const models: Array<TModelDefinition> = [];
  const parents: Array<IDictionaryParent> = [];
  const problems: Array<ILineProblem> = [];
  let section: TNullable<string> = null;

  for (const line of readLines(bytes, MAX_LINE_LENGTH)) {
    const text = cleanLine(line.text);

    if (text === "" || text.startsWith(COMMENT)) {
      continue;
    }

    if (isNil(section)) {
      section = SECTIONS.find(name => text.startsWith(name)) ?? null;

      continue;
    }

    if (text.startsWith(SECTION_END)) {
      section = null;

      continue;
    }

    const { model, parent, problem } = readSectionLine(text, section);

    if (!isNil(model)) {
      models.push(model);
    }

    if (!isNil(parent)) {
      parents.push(parent);
    }

    if (!isNil(problem)) {
      problems.push({ line: line.number, message: problem });
    }
  }

  return { models, parents, problems };
}
