import type { TNullable } from "@eoussama/core";
import type { IGameModel, IGameProblem, ILoadedPreview } from "@satd/game";
import type { IPreviewIssue, IPreviewSubject } from "@satd/preview";

import type { TArchiveReach } from "../enums/archive-reach.enum.ts";
import type { IPreviewAnswer } from "../types/preview.type.ts";

import { EModelGroup, findCatalogModel } from "@satd/catalog";
import { EGameProblemCode } from "@satd/game";
import { listWords, t } from "@satd/language";
import { EPreviewKind, EPreviewProblem, FIRST_OBJECT_MODEL, FIRST_VEHICLE_MODEL, FIRST_WEAPON_MODEL, LAST_VEHICLE_MODEL, LAST_WEAPON_MODEL, REPLACED_OBJECT_MODELS, REPLACED_VEHICLE_MODELS } from "@satd/preview";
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
  return t("game.theFilesOfCustomModelNumberAre", { number });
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
    return t("game.theGameShowsModelInThePlace", { model: toTitle(subject.model), number: toTitle(number) });
  }

  if (REPLACED_OBJECT_MODELS.has(number)) {
    return t("game.theGameNeverPreviewsModelNumberIt", { number });
  }

  if (isLost) {
    return describeLost(number);
  }

  if (isCustomNumber(number)) {
    return t("game.theProjectHasNoCustomModelNumber", { number });
  }

  return number >= FIRST_UNSAFE_MODEL
    ? t("game.noModelHasTheNumberNumberThe", { number, firstUnsafeModel: FIRST_UNSAFE_MODEL })
    : t("game.noModelHasTheNumberNumberThe2", { number });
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
  const reasons = issues.some(issue => issue.problem === EPreviewProblem.MISSING_PART) ? [t("game.aPartOfModelHasNoPlace", { model: toTitle(subject.model, subject.definition) })] : [];

  if (texture === undefined) {
    return reasons;
  }

  return [...reasons, textures.length === 1
    ? t("game.theTextureDictionaryHasNoTextureTexture", { texture })
    : t("game.theTextureDictionaryLacksTextures", { count: textures.length, textures: listWords([...textures.slice(0, TEXTURES_TOLD), ...others > 0 ? [t("common.countMore", { count: others })] : []]) })];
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
    return { picture: null, lack: EPreviewLack.AWAY, reasons: [t("gameMessage.yourFolderWasReadBeforeTheEditor")] };
  }

  if (subject.kind === EPreviewKind.NONE && !isUntold) {
    const shown = t("game.itShowsSkinsVehiclesFromFirstvehiclemodelTo", { firstVehicleModel: FIRST_VEHICLE_MODEL, lastVehicleModel: LAST_VEHICLE_MODEL, firstWeaponModel: FIRST_WEAPON_MODEL, lastWeaponModel: LAST_WEAPON_MODEL, firstObjectModel: FIRST_OBJECT_MODEL });

    return { picture: null, lack: EPreviewLack.NOT_SHOWN, reasons: [t("game.theGameShowsNoModelForThe", { number, shown })] };
  }

  // A file the browser kept and lost is had back from the folder, and so is one of a folder that was moved.
  const unread = problems.find(problem => problem.code === EGameProblemCode.UNREADABLE_FILE);

  if (unread !== undefined) {
    return { picture: null, lack: EPreviewLack.AWAY, reasons: [t("game.messageReadYourGameFolderAgainTo", { message: unread.message })] };
  }

  // What is wrong with no file in particular is a model that has none, as the player has.
  const unmade = problems.find(problem => problem.path === null);

  if (unmade !== undefined) {
    return { picture: null, lack: EPreviewLack.MISSING, reasons: [unmade.message] };
  }

  const isAbsent = isUntold || problems.some(problem => problem.code === EGameProblemCode.MISSING_FILE);

  if (isAbsent && reach === EArchiveReach.AWAY) {
    return { picture: null, lack: EPreviewLack.AWAY, reasons: [t("game.titleIsNotKeptInThisBrowser", { title })] };
  }

  if (reach === EArchiveReach.NONE) {
    return { picture: null, lack: EPreviewLack.MISSING, reasons: [t("game.titleCannotBeShownYourGameFolder", { title })] };
  }

  return { picture: null, lack: EPreviewLack.MISSING, reasons: problems.length === 0 ? [t("game.nothingInYourGameFolderSaysWhat", { number })] : problems.map(problem => problem.message) };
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
