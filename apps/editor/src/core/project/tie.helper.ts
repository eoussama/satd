import type { IOpenedFile } from "../types/file.type.ts";
import type { IProject, IProjectFile } from "../types/project.type.ts";
import type { ITabWork } from "../types/tab.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { tryCatch } from "@eoussama/core";
import { useDocumentStore } from "../../state/document.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { deleteTie, listTies, writeTie } from "../storage/ties.helper.ts";
import { changeKeeping, findAnyWork, listLoaded, readWork } from "../tabs/work.helper.ts";
import { hashContent, hashText } from "./content.helper.ts";
import { readProjectMark, toOtherMark } from "./mark.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";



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
 * Tell of the file of a project that is open: whether it has the project as it is,
 * or was left behind already, in which case the user is not asked about it until the project changes
 *
 * @param tie - What ties the project to the file
 * @param work - What the window has of the project, which is the one being edited unless given
 * @returns The file of the project
 */
export function toProjectFile(tie: IFileTie, work: ITabWork = readWork()): IProjectFile {
  const mark = readProjectMark(work);
  const isOn = work.document.history === useDocumentStore.getState().history;

  return hashContent(snapshotProject(isOn ? null : work)) === tie.content
    ? { ...tie, mark, left: null }
    : { ...tie, mark: toOtherMark(mark), left: mark };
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
 * A file holds one project: another one that was tied to the same file no longer is, one that is open or whose tab can be opened again included.
 * A browser that keeps nothing keeps none of it, and the project itself is said not to be kept.
 *
 * @param id - The id of the project
 * @param tie - What ties it to the file
 * @returns A promise that settles once it is kept
 */
export async function keepTie(id: string, tie: IFileTie): Promise<void> {
  const shelved = useTabsStore.getState().closed.map(tab => tab.id);

  for (const other of [...listLoaded(), ...shelved].filter(known => known !== id)) {
    const file = findAnyWork(other)?.project.file ?? null;

    if (file !== null && await isSameFile(file, tie)) {
      changeKeeping(other, { file: null });
    }
  }

  const [, ties] = await listTies();

  for (const [other, known] of ties ?? []) {
    if (other !== id && await isSameFile(known, tie)) {
      await deleteTie(other);
    }
  }

  await writeTie(id, { name: tie.name, handle: tie.handle, modifiedAt: tie.modifiedAt, text: tie.text, content: tie.content });
}
