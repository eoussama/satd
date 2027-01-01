import type { TNullable } from "@eoussama/core";

import type { TAnswer } from "../enums/answer.enum.ts";
import type { IProjectFile } from "../types/project.type.ts";

import { isDefined, tryCatch } from "@eoussama/core";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { PREFAB_FILE, PROJECT_FILE } from "../consts/file.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { readText } from "../file/decode.helper.ts";
import { canWriteFile, saveFile, toFileName } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { listWithHeld, serializePrefabs } from "../prefab/file.helper.ts";
import { toPrefab } from "../prefab/library.helper.ts";
import { noteUse } from "../support/use.helper.ts";
import { changeKeeping, findWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { keepProject } from "./autosave.helper.ts";
import { hashText, serializeFile } from "./content.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { isFileUnsettled, snapshotProject } from "./snapshot.helper.ts";
import { keepTie, toFileTie } from "./tie.helper.ts";
import { formatAge } from "./time.helper.ts";



/**
 * @description
 * What a browser calls the error of a file that is no longer where it was
 */
const GONE = "NotFoundError";

/**
 * @description
 * Look at the file the project is tied to before it is written over: something else may have changed it since it was last
 * read or written, as another computer does that shares the folder, and what it holds now would be lost without a word.
 * The user is asked then. A file that cannot be looked at is left to the writing, which says what is wrong with it.
 *
 * @param file - The file the project is tied to
 * @param handle - What writes back to it
 * @returns A promise that settles with the answer: to write it when nothing was asked, or with null when the file is gone
 */
async function lookAtFile(file: IProjectFile, handle: FileSystemFileHandle): Promise<TNullable<TAnswer>> {
  const [error, now] = await tryCatch<Error, File>(async () => handle.getFile());

  if (error !== null) {
    return error.name === GONE ? null : EAnswer.CONFIRM;
  }

  if (now.lastModified === file.modifiedAt || hashText(await readText(now)) === file.text) {
    return EAnswer.CONFIRM;
  }

  return useDialogStore.getState().ask({
    title: `Save over ${file.name}?`,
    message: `Something else changed the file ${formatAge(now.lastModified, Date.now())}, after SATD last had it. Saving puts this project in place of what the file holds now, which cannot be brought back.`,
    confirm: "Save over it",
    destructive: true,
    alternative: "Save as a new file",
  });
}

/**
 * @description
 * Save a project that is open as a file, and tie the project to the file: from then on the status bar says
 * whether the file has the project as it is, and saving writes to the same file again.
 *
 * - A project tied to a file the browser can write back to is written there, and nothing is asked.
 * - Otherwise the user is asked where to save where the browser can ask, and the file is downloaded elsewhere:
 *   under the name of the file the project is tied to, or under the name of the project when it has none.
 * - Saving anew forgets the file the project is tied to first, so the user is asked, or handed a file named after the project.
 * - A prefab is saved as one, with those that it holds, in the version the browser keeps it as.
 * - A file that something else changed meanwhile is written over only when the user says so, and one that is gone is asked for again.
 *
 * A file that cannot be written is said so, and the project stays tied to what it was tied to.
 * The browser keeps what ties the two, so that the project and the file find each other on a later visit.
 *
 * @param anew - Whether to save somewhere new whatever file the project is tied to, which it is not unless given
 * @param id - The id of the project, which is the one being edited unless given
 * @returns A promise that settles with whether the project was saved, which it was not if the user gave up or the writing failed
 */
export async function saveProjectFile(anew: boolean = false, id: string = useProjectStore.getState().id): Promise<boolean> {
  if (isDefined(findWork(id)?.project.prefab)) {
    // Which version it is is told as the browser keeps it, and the copies of others go by the one the file says.
    await keepProject(id);
  }

  const work = findWork(id);

  if (work === null) {
    return false;
  }

  const tied = anew ? null : work.project.file;
  const project = snapshotProject(id === useProjectStore.getState().id ? null : work);
  const mark = readProjectMark(work);
  const prefab = toPrefab(id, project);
  const kind = prefab === null ? PROJECT_FILE : PREFAB_FILE;
  const name = toFileName(tied?.name ?? project.document.name, kind);
  const text = prefab === null ? serializeFile(project, id) : serializePrefabs([prefab, ...listWithHeld(id).slice(1)]);
  let handle = tied?.handle ?? null;

  if (tied !== null && handle !== null) {
    if (!await canWriteFile(handle)) {
      notify(`${name} was not saved. The browser did not let SATD write to it.`, { tone: EToastTone.ERROR, action: { label: "Save as a new file", run: () => void saveProjectFile(true, id) } });

      return false;
    }

    const answer = await lookAtFile(tied, handle);

    if (answer === EAnswer.CANCEL) {
      return false;
    }

    if (answer === EAnswer.ALTERNATIVE) {
      return saveProjectFile(true, id);
    }

    handle = answer === null ? null : handle;
  }

  const [error, saved] = await saveFile(kind, name, text, handle);

  if (error !== null) {
    notify(`${name} could not be saved. ${describeFileError(error)}`, { tone: EToastTone.ERROR });

    return false;
  }

  if (saved === null) {
    return false;
  }

  const tie = toFileTie({ ...saved, text }, project);

  // The project may have been left for another while the file was written, and is told of all the same.
  changeKeeping(id, { file: { ...tie, mark, left: null } });
  await keepTie(id, tie);
  notify(`Saved to ${saved.name}`);
  noteUse();

  return true;
}

/**
 * @description
 * Check if closing a project asks about its file: it is behind, the user did not choose to leave it so, and the settings have the editor ask.
 * A window that does not edit the project leaves the file to the one that does, which may have changed the project since.
 *
 * @param id - The id of the project
 * @returns True if it does, false otherwise, as for a project that was not read since the window opened
 */
export function isFileAsked(id: string): boolean {
  const work = findWork(id);

  return work !== null
    && work.project.file !== null
    && work.project.away === null
    && isFileUnsettled(work)
    && useSettingsStore.getState().settings.editor.confirmations[EConfirmation.LEAVE_FILE];
}

/**
 * @description
 * Make sure the file of a project that is open is not left behind without the user knowing, before the project is closed.
 * When the file is behind and the settings have the editor ask, the user is asked whether to save it first:
 * saving goes on once the file is written, not saving goes on at once, and canceling stays.
 * One who chose not to save it is not asked again until the project changes.
 * Whatever the answer, the browser keeps the project as it is: only the file is at stake.
 *
 * @param id - The id of the project, which is the one being edited unless given
 * @returns A promise that settles with whether the project can be closed
 */
export async function settleFile(id: string = useProjectStore.getState().id): Promise<boolean> {
  const work = findWork(id);
  const file = work?.project.file ?? null;

  if (work === null || file === null || !isFileAsked(id)) {
    return true;
  }

  const answer = await useDialogStore.getState().ask({
    title: `Save the changes to ${file.name}?`,
    message: "The project has changes the file does not. This browser keeps them either way, and the file stays as it was last saved unless you save it now.",
    confirm: "Save",
    destructive: false,
    alternative: "Don't save",
  });

  if (answer === EAnswer.CONFIRM) {
    return saveProjectFile(false, id);
  }

  if (answer === EAnswer.ALTERNATIVE) {
    changeKeeping(id, { file: { ...file, left: readProjectMark(work) } });
  }

  return answer === EAnswer.ALTERNATIVE;
}
