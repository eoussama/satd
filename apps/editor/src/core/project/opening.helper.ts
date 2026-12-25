import type { TNullable, TResult } from "@eoussama/core";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IFiledProject, IProject } from "../types/project.type.ts";
import type { IFileTie } from "../types/tie.type.ts";
import type { IKnownProject } from "./known.helper.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { PROJECT_FILE } from "../consts/file.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { openFile, readDroppedFile, readFile } from "../file/file.helper.ts";
import { toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { dismissToast, notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";
import { keepProject } from "./autosave.helper.ts";
import { isSameProject, parseFile } from "./content.helper.ts";
import { findKnownProject } from "./known.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { bringProjectBack, leaveProject, showKept, showProject } from "./session.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";
import { keepTie, toFileTie, toProjectFile } from "./tie.helper.ts";
import { createVersionQuestion } from "./versions.helper.ts";



/**
 * @description
 * Show the project of a file under an id, tied to the file, and keep it at once and not at its first change:
 * it is someone's work, already
 *
 * @param id - The id of the project
 * @param project - The project the file holds
 * @param tie - What ties the two
 * @returns A promise that settles once the browser has kept the project, or was said not to have
 */
async function showFiled(id: string, project: IProject, tie: IFileTie): Promise<void> {
  showProject(id, project, tie);

  // What the project holds is noted before the browser is asked, so that what changes while the browser writes is still to be kept.
  const mark = readProjectMark();
  const [error, summary] = await writeProject(id, snapshotProject(), Date.now());

  if (error === null) {
    useProjectStore.getState().keep(summary, mark);
    await keepTie(id, tie);
  }
  else {
    useProjectStore.getState().report(ESaveStatus.FAILED, error.failure);
  }
}

/**
 * @description
 * Go back to a project this browser has, from a file that is of it, and tie the project to that file.
 * With the project open already there is nothing to leave, and that it is open is said.
 *
 * @param known - The project
 * @param tie - What ties it to the file
 * @returns A promise that settles once the project shows, or the user chose to stay with the one that is open
 */
async function goBack(known: IKnownProject, tie: IFileTie): Promise<void> {
  const { id, project: { document: { name } } } = known;

  if (id !== useProjectStore.getState().id) {
    if (!await leaveProject()) {
      return;
    }

    await keepTie(id, tie);
    await showKept(id, name, tie);

    return;
  }

  useProjectStore.getState().attach(toProjectFile(tie));
  await keepTie(id, tie);
}

/**
 * @description
 * Put the version of a project its file holds in place of the one this browser has, as the user asked.
 * A toast offers to bring the other one back, until the project is changed: bringing it back then would lose the change.
 *
 * @param known - The project as this browser has it
 * @param file - The file
 * @param project - The project the file holds
 * @returns A promise that settles once the version of the file shows, or the user chose to stay with the project that is open
 */
async function takeFiled(known: IKnownProject, file: IOpenedFile, project: IProject): Promise<void> {
  const { id, tie } = known;
  const isOpen = id === useProjectStore.getState().id;
  const record = toProjectRecord(id, known.project, known.changedAt);

  if (!isOpen && !await leaveProject()) {
    return;
  }

  await showFiled(id, project, toFileTie(file, project));

  const { history } = useDocumentStore.getState();
  const toast = notify(`${project.document.name} is now as ${file.name} has it`, { action: { label: "Undo", run: () => void bringProjectBack(record, tie, null) } });
  const stop = useDocumentStore.subscribe((state) => {
    if (state.history !== history) {
      stop();
      dismissToast(toast);
    }
  });
}

/**
 * @description
 * Show the project of a file the user handed the editor. The file is not trusted: one that is not a project is refused,
 * with what is wrong with it, and nothing changes.
 *
 * - A file of a project this browser does not have opens as a project of its own, tied to the file. It keeps the id the file says,
 *   so that a later version of the file is known to be of it.
 * - A file of a project this browser has goes back to that project when the two hold the same.
 * - When they do not, the user is asked which goes on. Either stays where it is until then, and they can have both.
 *
 * The project being edited is left only once all of this is known, and is settled and kept first.
 *
 * @param file - The file, as it was read
 * @param filed - The project it holds
 * @returns A promise that settles once a project shows, or the user chose to stay
 */
async function showFile(file: IOpenedFile, filed: IFiledProject): Promise<void> {
  const known = await findKnownProject(file, filed);
  const tie = toFileTie(file, filed.project);

  if (known === null) {
    if (await leaveProject()) {
      await showFiled(filed.id ?? createId(), filed.project, tie);
    }

    return;
  }

  if (isSameProject(known.project, filed.project)) {
    const isOpen = known.id === useProjectStore.getState().id;

    await goBack(known, tie);

    if (isOpen) {
      notify(`${known.project.document.name} is open already, just as ${file.name} has it`);
    }

    return;
  }

  const answer = await useDialogStore.getState().ask(createVersionQuestion(file, filed.project, known.project, known.changedAt, known.isTied ? known.tie : null));

  if (answer === EAnswer.FIRST) {
    await goBack(known, tie);
  }
  else if (answer === EAnswer.SECOND) {
    await takeFiled(known, file, filed.project);
  }
  else if (answer === EAnswer.ALTERNATIVE) {
    // The file goes to the other project. With the one it leaves open there is nothing to ask about it: saving there would write over what is being opened.
    const isGiven = known.isTied && known.id === useProjectStore.getState().id;

    if (isGiven) {
      await keepProject();
    }

    if (isGiven || await leaveProject()) {
      await showFiled(createId(), filed.project, tie);
    }
  }
}

/**
 * @description
 * Open what came of reading a file: its project, or why it could not be read or is no project
 *
 * @param read - The file, nothing when there is none to open, or the error that kept it from being read
 * @returns A promise that settles once a project shows, the file was refused, or the user chose to stay
 */
async function open(read: TResult<Error, TNullable<IOpenedFile>>): Promise<void> {
  const [error, file] = read;

  if (error !== null) {
    notify(`The file could not be read. ${error.message}`, { tone: EToastTone.ERROR });
  }

  if (file === null) {
    return;
  }

  const [problem, filed] = parseFile(file.text);

  if (problem !== null) {
    notify(`${file.name} was not opened. ${problem.message}`, { tone: EToastTone.ERROR });

    return;
  }

  await showFile(file, filed);
}

/**
 * @description
 * Ask the user for a project file, and show its project. A file that cannot be read is said so.
 *
 * @returns A promise that settles once the project is shown, the file was refused, or the user gave up
 */
export async function openProjectFile(): Promise<void> {
  await open(await openFile(PROJECT_FILE));
}

/**
 * @description
 * Show the project of a file the installed editor was launched with, as when a project file is opened with it from the system.
 * It goes the way of a file that is picked: one that is not a project is refused, and the project being edited is settled and kept first.
 *
 * @param handle - What the browser gave of the file
 * @returns A promise that settles once the project is shown, the file was refused, or the user chose to stay
 */
export async function openLaunchedProject(handle: FileSystemHandle): Promise<void> {
  await open(await readFile(handle));
}

/**
 * @description
 * Show the project of a file that was dropped on the window. It has to be called while the drop is being told of,
 * which is the only time the browser gives what was dropped.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @returns A promise that settles once the project is shown, the file was refused, or nothing that is a file was dropped
 */
export async function openDroppedProject(transfer: DataTransfer): Promise<void> {
  await open(await readDroppedFile(transfer));
}
