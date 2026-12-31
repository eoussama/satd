import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IVersionQuestion } from "../types/question.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { hashContent, hashText } from "./content.helper.ts";
import { formatCount } from "./time.helper.ts";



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
export function describeDifference(browser: IDocument, other: IDocument, from: string = "the file"): string {
  const [ours, theirs] = [browser, other].map(({ textdraws }) => new Map(textdraws.map(textdraw => [textdraw.id, JSON.stringify({ ...textdraw, group: null })]))) as [Map<string, string>, Map<string, string>];
  const left = Array.from(ours.keys()).filter(id => !theirs.has(id)).length;
  const added = Array.from(theirs.keys()).filter(id => !ours.has(id)).length;
  const changed = Array.from(ours).filter(([id, textdraw]) => theirs.has(id) && theirs.get(id) !== textdraw).length;
  const said = [
    ...(left === 0 ? [] : [`${formatCount(left)} ${left === 1 ? "is" : "are"} only in this browser`]),
    ...(added === 0 ? [] : [`${formatCount(added)} ${added === 1 ? "is" : "are"} only in ${from}`]),
    ...(changed === 0 ? [] : [`${formatCount(changed)} ${changed === 1 ? "is" : "are"} in both and not the same`]),
  ];

  if (said.length === 0 && [browser, other].some(({ palettes }) => palettes.length > 0)) {
    return "Their TextDraws are the same. What differs is their palettes, their order, their groups, the name, the guides, or how the editor shows or exports them.";
  }

  if (said.length === 0) {
    return "Their TextDraws are the same. What differs is their order, their groups, the name, the guides, or how the editor shows or exports them.";
  }

  return `${said.length === 1 ? said.join("") : `${said.slice(0, -1).join(", ")}, and ${said.at(-1)}`}.`;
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
    return `This browser has the project of ${file.name} already, and the two are not the same.`;
  }

  const isFileChanged = tie.text !== hashText(file.text);
  const isProjectChanged = tie.content !== hashContent(project);

  if (isFileChanged && isProjectChanged) {
    return `Both the project in this browser and ${file.name} were changed since they were last the same.`;
  }

  return isFileChanged
    ? `Something else changed ${file.name} since SATD last had it.`
    : `The project was changed in this browser after ${file.name} was last saved.`;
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
    title: `Which ${project.document.name} do you want to go on with?`,
    message: `${describeChange(file, project, tie)} ${describeDifference(project.document, filed.document)}`,
    versions: [
      {
        title: "In this browser",
        name: project.document.name,
        count: project.document.textdraws.length,
        changedAt,
        outcome: "The file stays as it is until you save.",
        choose: "Use this browser's",
      },
      {
        title: "In the file",
        name: filed.document.name,
        count: filed.document.textdraws.length,
        changedAt: file.modifiedAt,
        outcome: "It takes the place of the one in this browser. You can undo that right after.",
        choose: "Use the file's",
      },
    ],
    alternative: "Open the file as another project",
  };
}
