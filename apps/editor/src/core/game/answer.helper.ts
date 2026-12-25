import type { TNullable } from "@eoussama/core";
import type { IGameModel, IGameProblem, ILoadedPreview } from "@satd/game";
import type { IPreviewIssue, IPreviewSubject } from "@satd/preview";

import type { TArchiveReach } from "../enums/archive-reach.enum.ts";
import type { IPreviewAnswer } from "../types/preview.type.ts";

import { EModelGroup, findCatalogModel } from "@satd/catalog";
import { EGameProblemCode } from "@satd/game";
import { EPreviewKind, EPreviewProblem, FIRST_OBJECT_MODEL, FIRST_VEHICLE_MODEL, FIRST_WEAPON_MODEL, LAST_VEHICLE_MODEL, LAST_WEAPON_MODEL, REPLACED_OBJECT_MODELS, REPLACED_VEHICLE_MODELS } from "@satd/preview";
import { MODELS_UNREAD } from "../consts/game-message.const.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { formatModel, isCustomNumber } from "../model/number.helper.ts";



/**
 * @description
 * The first number past the game's own table of models. The original client crashed on it when it was tried.
 */
const FIRST_UNSAFE_MODEL = 20000;

/**
 * @description
 * How many of the textures a custom model lacks are named, before the rest of them are counted
 */
const TEXTURES_TOLD = 3;

/**
 * @description
 * What was read of the game for a model preview, to tell the user of
 */
export interface IPreviewReading {

  /**
   * @description
   * The model number the preview asks for, as the client reads it
   */
  readonly number: number;

  /**
   * @description
   * What was read for the number
   */
  readonly model: IGameModel;

  /**
   * @description
   * What rendering the preview gave
   */
  readonly rendered: ILoadedPreview;

  /**
   * @description
   * Whether every file that says which model each number is could be read, so that a number none of them names has no model
   */
  readonly isDefined: boolean;

  /**
   * @description
   * Whether the number is that of a custom model of the project whose files are not in this browser
   */
  readonly isLost: boolean;

  /**
   * @description
   * Whether the archives of the game can be read now
   */
  readonly reach: TArchiveReach;
}

/**
 * @description
 * Name a model for a sentence: by what people call it or else by what its definition calls it, with its number,
 * and by its number alone when nothing names it
 *
 * @param number - The number of the model
 * @param definition - What the definition files say of it, or null
 * @returns The name, such as "Infernus (411)" or "Model 12345"
 */
function toTitle(number: number, definition: IPreviewSubject["definition"] = null): string {
  return formatModel(number, findCatalogModel(number)?.name ?? (definition?.id === number ? definition.modelName : null));
}

/**
 * @description
 * Say that the files of a custom model are not in this browser
 *
 * @param number - The number of the model
 * @returns What to say
 */
function describeLost(number: number): string {
  return `The files of custom model ${number} are not in this browser. Give them to the project again to see it.`;
}

/**
 * @description
 * Say why there is another model in the picture than the one that was asked for, if there is
 *
 * @param number - The model number the preview asks for
 * @param subject - What the client draws for it
 * @param isLost - Whether it is a custom model of the project whose files are not in this browser
 * @returns Why, or null when the model is the one that was asked for
 */
function describeStandIn(number: number, subject: IPreviewSubject, isLost: boolean): TNullable<string> {
  if (subject.model === number) {
    return null;
  }

  if (REPLACED_VEHICLE_MODELS.has(number)) {
    return `The game shows ${toTitle(subject.model)} in the place of ${toTitle(number)}.`;
  }

  if (REPLACED_OBJECT_MODELS.has(number)) {
    return `The game never previews model ${number}. It shows a placeholder in its place.`;
  }

  if (isLost) {
    return describeLost(number);
  }

  if (isCustomNumber(number)) {
    return `The project has no custom model ${number}. The game shows a placeholder for a model it does not have.`;
  }

  return number >= FIRST_UNSAFE_MODEL
    ? `No model has the number ${number}. The original client can crash on a number of ${FIRST_UNSAFE_MODEL} or more.`
    : `No model has the number ${number}. The game shows a placeholder in its place.`;
}

/**
 * @description
 * Say what of a picture is not what the client renders, in words to show a user. A texture a model names and none
 * of its dictionaries has is no news of a stock model: the game draws it without the texture too.
 * Of a custom model it is, since the two files are the user's own to mend. All that are missing are said at once:
 * a dictionary that is of another model has none of them.
 *
 * @param subject - What the client draws
 * @param issues - What is not as the client renders it
 * @returns What to say, nothing when there is nothing to say
 */
function describeIssues(subject: IPreviewSubject, issues: ReadonlyArray<IPreviewIssue>): ReadonlyArray<string> {
  const textures = isCustomNumber(subject.model) ? issues.filter(issue => issue.problem === EPreviewProblem.MISSING_TEXTURE).map(issue => issue.subject) : [];
  const [texture] = textures;
  const others = textures.length - TEXTURES_TOLD;
  const reasons = issues.some(issue => issue.problem === EPreviewProblem.MISSING_PART) ? [`A part of ${toTitle(subject.model, subject.definition)} has no place in it, and is left out.`] : [];

  if (texture === undefined) {
    return reasons;
  }

  return [...reasons, textures.length === 1
    ? `The texture dictionary has no texture ${texture}. What is painted with it has its plain color.`
    : `The texture dictionary lacks ${textures.length} textures the model names: ${textures.slice(0, TEXTURES_TOLD).join(", ")}${others > 0 ? ` and ${others} more` : ""}. What is painted with them has its plain color.`];
}

/**
 * @description
 * Put why there is no picture in words, and tell what can be done about it
 *
 * @param reading - What was read of the game for the preview
 * @returns What there is to tell
 */
function describeLack(reading: IPreviewReading): IPreviewAnswer {
  const { number, model: { subject, problems }, isDefined, isLost, reach } = reading;
  const title = toTitle(number, subject.definition);
  // A skin is only told by the definition files. Without them its number is one the client draws nothing for.
  const isUntold = subject.definition === null && (!isDefined || (subject.kind === EPreviewKind.NONE && findCatalogModel(number)?.group === EModelGroup.SKIN));

  if (isLost) {
    return { picture: null, lack: EPreviewLack.MISSING, reasons: [describeLost(number)] };
  }

  if (reach === EArchiveReach.UNREAD) {
    return { picture: null, lack: EPreviewLack.AWAY, reasons: [MODELS_UNREAD] };
  }

  if (subject.kind === EPreviewKind.NONE && !isUntold) {
    const shown = `It shows skins, vehicles from ${FIRST_VEHICLE_MODEL} to ${LAST_VEHICLE_MODEL}, and objects from ${FIRST_WEAPON_MODEL} to ${LAST_WEAPON_MODEL} and from ${FIRST_OBJECT_MODEL} on.`;

    return { picture: null, lack: EPreviewLack.NOT_SHOWN, reasons: [`The game shows no model for the number ${number}. ${shown}`] };
  }

  // A file the browser kept and lost is had back from the folder, and so is one of a folder that was moved.
  const unread = problems.find(problem => problem.code === EGameProblemCode.UNREADABLE_FILE);

  if (unread !== undefined) {
    return { picture: null, lack: EPreviewLack.AWAY, reasons: [`${unread.message} Read your game folder again to have it back.`] };
  }

  // What is wrong with no file in particular is a model that has none, as the player has.
  const unmade = problems.find(problem => problem.path === null);

  if (unmade !== undefined) {
    return { picture: null, lack: EPreviewLack.MISSING, reasons: [unmade.message] };
  }

  const isAbsent = isUntold || problems.some(problem => problem.code === EGameProblemCode.MISSING_FILE);

  if (isAbsent && reach === EArchiveReach.AWAY) {
    return { picture: null, lack: EPreviewLack.AWAY, reasons: [`${title} is not kept in this browser, and your game folder is out of reach. Bring the folder back to show it.`] };
  }

  if (reach === EArchiveReach.NONE) {
    return { picture: null, lack: EPreviewLack.MISSING, reasons: [`${title} cannot be shown: your game folder has no models/gta3.img, which the models are in.`] };
  }

  return { picture: null, lack: EPreviewLack.MISSING, reasons: problems.length === 0 ? [`Nothing in your game folder says what model ${number} is.`] : problems.map(problem => problem.message) };
}

/**
 * @description
 * Tell what rendering a model preview came to in a way to show a user: the picture with what of it is not as it would be
 * in the game, or why there is none and whether the user's folder would help.
 * A placeholder is only shown for a number the definition files do not name when all of them could be read:
 * otherwise the model may well be there, and it is said that nothing tells.
 *
 * @param reading - What was read of the game for the preview
 * @returns The picture or why there is none, and what to say of it
 */
export function describePreview(reading: IPreviewReading): IPreviewAnswer {
  const { number, model: { subject }, rendered: { picture, issues, problems }, isDefined, isLost } = reading;
  const isGuess = subject.model !== number && !isDefined && !REPLACED_VEHICLE_MODELS.has(number) && !REPLACED_OBJECT_MODELS.has(number);

  if (picture === null || isGuess) {
    return describeLack(isGuess ? { ...reading, model: { ...reading.model, subject: { ...subject, definition: null } } } : reading);
  }

  const wrong: ReadonlyArray<IGameProblem> = problems;
  const reasons = [describeStandIn(number, subject, isLost), ...wrong.map(problem => problem.message), ...describeIssues(subject, issues)];

  return { picture, lack: null, reasons: Array.from(new Set(reasons.filter(reason => reason !== null))) };
}
