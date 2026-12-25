import type { IOpenedFile } from "../types/file.type.ts";
import type { IProject, IProjectFile } from "../types/project.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { tryCatch } from "@eoussama/core";
import { createDocument } from "@satd/model";
import { deleteTie, listTies, writeTie } from "../storage/ties.helper.ts";
import { hashContent, hashText } from "./content.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";



/**
 * @description
 * A document no project has, for what a file that is behind held: nothing the project becomes is the same as it
 */
const ELSE = createDocument({ name: "" });

/**
 * @description
 * Tell what ties a project to a file that was just read or written
 *
 * @param file - The file, with what it holds
 * @param project - The project the file holds
 * @returns What ties the two
 */
export function toFileTie(file: IOpenedFile, project: IProject): IFileTie {
  return { name: file.name, handle: file.handle, modifiedAt: file.modifiedAt, text: hashText(file.text), content: hashContent(project) };
}

/**
 * @description
 * Tell of the file of the project being edited, now that the project is open: whether it has the project as it is,
 * or was left behind already, in which case the user is not asked about it until the project changes
 *
 * @param tie - What ties the project to the file
 * @returns The file of the project being edited
 */
export function toProjectFile(tie: IFileTie): IProjectFile {
  const mark = readProjectMark();

  return hashContent(snapshotProject()) === tie.content
    ? { ...tie, mark, left: null }
    : { ...tie, mark: { ...mark, document: ELSE }, left: mark };
}

/**
 * @description
 * Check if two files are one file: by what the browser gave to write back to them with where it gave that for both,
 * and otherwise by what they are called and what they hold
 *
 * @param first - A file
 * @param second - Another
 * @returns A promise that settles with whether they are the same
 */
export async function isSameFile(first: IFileTie, second: IFileTie): Promise<boolean> {
  const { handle } = first;
  const other = second.handle;

  if (handle === null || other === null) {
    return handle === other && first.name === second.name && first.text === second.text;
  }

  const [, same] = await tryCatch<Error, boolean>(async () => handle.isSameEntry(other));

  return same === true;
}

/**
 * @description
 * Have the browser keep what ties a project to its file, for the next time the project or the file is opened.
 * A file holds one project: another one that was tied to the same file no longer is.
 * A browser that keeps nothing keeps none of it, and the project itself is said not to be kept.
 *
 * @param id - The id of the project
 * @param tie - What ties it to the file
 * @returns A promise that settles once it is kept
 */
export async function keepTie(id: string, tie: IFileTie): Promise<void> {
  const [, ties] = await listTies();

  for (const [other, known] of ties ?? []) {
    if (other !== id && await isSameFile(known, tie)) {
      await deleteTie(other);
    }
  }

  await writeTie(id, { name: tie.name, handle: tie.handle, modifiedAt: tie.modifiedAt, text: tie.text, content: tie.content });
}
