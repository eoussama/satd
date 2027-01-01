import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IVersionQuestion } from "../types/question.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { listWords, t } from "@satd/language";
import { hashContent, hashText } from "./content.helper.ts";



/**
 * @description
 * Tell how the TextDraws of two versions of a document differ, for a user to tell which version they want.
 * Which group one is in is nothing of what it is.
 *
 * @param browser - The document this browser has
 * @param other - The document it is held against
 * @param from - What that one came in, a file unless given
 * @returns What differs, in a sentence
 */
export function describeDifference(browser: IDocument, other: IDocument, from: string = t("project.versions.theFile")): string {
  const [ours, theirs] = [browser, other].map(({ textdraws }) => new Map(textdraws.map(textdraw => [textdraw.id, JSON.stringify({ ...textdraw, group: null })]))) as [Map<string, string>, Map<string, string>];
  const left = Array.from(ours.keys()).filter(id => !theirs.has(id)).length;
  const added = Array.from(theirs.keys()).filter(id => !ours.has(id)).length;
  const changed = Array.from(ours).filter(([id, textdraw]) => theirs.has(id) && theirs.get(id) !== textdraw).length;
  const said = [
    ...(left === 0 ? [] : [t("project.countAreOnlyInThisBrowser", { count: left })]),
    ...(added === 0 ? [] : [t("project.countAreOnlyInFrom", { count: added, from })]),
    ...(changed === 0 ? [] : [t("project.countAreInBothAndNotThe", { count: changed })]),
  ];

  if (said.length === 0 && [browser, other].some(({ palettes }) => palettes.length > 0)) {
    return t("project.theirTextdrawsAreTheSameWhatDiffers");
  }

  if (said.length === 0) {
    return t("project.theirTextdrawsAreTheSameWhatDiffers2");
  }

  return `${listWords(said)}.`;
}

/**
 * @description
 * Tell which of a project and its file changed since they were last the same, as far as the browser knows
 *
 * @param file - The file, as it was read
 * @param project - The project as this browser has it
 * @param tie - What ties the project to this very file, or null when nothing does
 * @returns What changed, in a sentence
 */
function describeChange(file: IOpenedFile, project: IProject, tie: TNullable<IFileTie>): string {
  if (tie === null) {
    return t("project.thisBrowserHasTheProjectOfName", { name: file.name });
  }

  const isFileChanged = tie.text !== hashText(file.text);
  const isProjectChanged = tie.content !== hashContent(project);

  if (isFileChanged && isProjectChanged) {
    return t("project.bothTheProjectInThisBrowserAnd", { name: file.name });
  }

  return isFileChanged
    ? t("project.somethingElseChangedNameSinceSatdLast", { name: file.name })
    : t("project.theProjectWasChangedInThisBrowser", { name: file.name });
}

/**
 * @description
 * Ask which goes on of the project this browser has and the one its file holds: what each holds and when it was changed,
 * and what becomes of the other
 *
 * @param file - The file, as it was read
 * @param filed - The project it holds
 * @param project - The project as this browser has it
 * @param changedAt - When the project was last edited in this browser, in milliseconds since the first of January 1970
 * @param tie - What ties the project to this very file, or null when nothing does
 * @returns The question
 */
export function createVersionQuestion(file: IOpenedFile, filed: IProject, project: IProject, changedAt: number, tie: TNullable<IFileTie>): IVersionQuestion {
  return {
    title: t("project.whichNameDoYouWantToGo", { name: project.document.name }),
    message: `${describeChange(file, project, tie)} ${describeDifference(project.document, filed.document)}`,
    versions: [
      {
        title: t("project.inThisBrowser"),
        name: project.document.name,
        count: project.document.textdraws.length,
        changedAt,
        outcome: t("project.theFileStaysAsItIsUntil"),
        choose: t("project.useThisBrowsers"),
      },
      {
        title: t("project.inTheFile"),
        name: filed.document.name,
        count: filed.document.textdraws.length,
        changedAt: file.modifiedAt,
        outcome: t("project.itTakesThePlaceOfTheOne"),
        choose: t("project.useTheFiles"),
      },
    ],
    alternative: t("project.openTheFileAsAnotherProject"),
  };
}
