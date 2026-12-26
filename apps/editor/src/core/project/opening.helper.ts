import type { TNullable, TResult } from "@eoussama/core";

import type { TAdding } from "../enums/adding.enum.ts";
import type { IOpenedFile } from "../types/file.type.ts";
import type { IFiledProject, IProject } from "../types/project.type.ts";
import type { IFileTie } from "../types/tie.type.ts";
import type { IKnownProject } from "./known.helper.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { holdUntilGone } from "../cleaning/clean.helper.ts";
import { listProjectUses } from "../cleaning/uses.helper.ts";
import { EAdding } from "../enums/adding.enum.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { isSheetFile } from "../sheet/open.helper.ts";
import { hasProject, readProjectRecord, toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { dismissToast, notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";
import { claimProject } from "../window/claim.helper.ts";
import { isSameProject } from "./content.helper.ts";
import { announceUnkept } from "./failure.helper.ts";
import { findKnownProject } from "./known.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { bringProjectBack, leaveProject, showKept, showProject } from "./session.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";
import { keepTie, toFileTie, toProjectFile } from "./tie.helper.ts";
import { createVersionQuestion } from "./versions.helper.ts";



/**
 * @description
 * Tell which id the project of a file goes by that is none of the projects of this browser: the one the file says,
 * unless something is under it that could not be read, such as the project as a newer version of the editor kept it.
 * The project is another one then, and what is there stays as it is.
 *
 * @param filed - The project the file holds, with the id the file says
 * @returns A promise that settles with the id
 */
async function chooseId(filed: IFiledProject): Promise<string> {
  const [, isTaken] = filed.id === null ? [null, null] : await hasProject(filed.id);

  return filed.id === null || isTaken === true ? createId() : filed.id;
}

/**
 * @description
 * Tell what ties a project to the file it is opened from. A file of text ties it to nothing:
 * saving the project would write a project where the text was.
 *
 * @param file - The file, as it was read
 * @param project - The project the file holds
 * @returns What ties the two, or null for a file of text
 */
function tieTo(file: IOpenedFile, project: IProject): TNullable<IFileTie> {
  return isSheetFile(file.name) ? null : toFileTie(file, project);
}

/**
 * @description
 * Show the project of a file under an id, tied to the file, and keep it at once and not at its first change:
 * it is someone's work, already
 *
 * @param id - The id of the project
 * @param project - The project the file holds
 * @param tie - What ties the two, or null when nothing does
 * @returns A promise that settles once the browser has kept the project, or was said not to have
 */
async function showFiled(id: string, project: IProject, tie: TNullable<IFileTie>): Promise<void> {
  showProject(id, project, tie);

  // What the project holds is noted before the browser is asked, so that what changes while the browser writes is still to be kept.
  const mark = readProjectMark();
  const [error, summary] = await writeProject(id, snapshotProject(), Date.now());

  if (error === null) {
    useProjectStore.getState().keep(summary, mark);

    if (tie !== null) {
      await keepTie(id, tie);
    }
  }
  else {
    announceUnkept(error.failure);
  }
}

/**
 * @description
 * Go back to a project this browser has, from a file that is of it, and tie the project to that file.
 * The way back to the file is not given up for one that came without: as far as anyone can tell it is the same file.
 * A file of text ties nothing, and the project stays tied to what it was.
 * With the project open already there is nothing to leave, and that it is open is said.
 *
 * @param known - The project
 * @param file - What ties it to the file, or null when nothing does
 * @returns A promise that settles with whether the project shows, which it does not when the user chose to stay with the one that is open
 */
async function goBack(known: IKnownProject, file: TNullable<IFileTie>): Promise<boolean> {
  const { id, project: { document: { name } } } = known;
  const tie = file?.handle === null && known.tie?.name === file.name && known.tie.text === file.text ? known.tie : file;

  if (id !== useProjectStore.getState().id) {
    if (!await leaveProject() || !await claimProject(id, name)) {
      return false;
    }

    if (tie !== null) {
      await keepTie(id, tie);
    }

    return showKept(id, name, tie);
  }

  if (tie !== null) {
    useProjectStore.getState().attach(toProjectFile(tie));
    await keepTie(id, tie);
  }

  return true;
}

/**
 * @description
 * Put the version of a project its file holds in place of the one this browser has, as the user asked.
 * A toast offers to bring the other one back, until the project is changed: bringing it back then would lose the change.
 *
 * @param known - The project as this browser has it
 * @param file - The file
 * @param project - The project the file holds
 * @returns A promise that settles with whether the version of the file shows, which it does not when the user chose to stay with the project that is open
 */
async function takeFiled(known: IKnownProject, file: IOpenedFile, project: IProject): Promise<boolean> {
  const { id, tie } = known;
  const isOpen = id === useProjectStore.getState().id;

  if (!isOpen && !(await leaveProject() && await claimProject(id, known.project.document.name))) {
    return false;
  }

  // Another window may have gone on with the project while the user was asked: what is brought back is what it was last.
  const [, kept] = isOpen ? [null, null] : await readProjectRecord(id);
  const record = kept ?? toProjectRecord(id, known.project, known.changedAt);

  await showFiled(id, project, toFileTie(file, project));

  const { history } = useDocumentStore.getState();
  const since = useProjectStore.getState().projects.find(listed => listed.id === id)?.updatedAt ?? null;
  const letGo = holdUntilGone(listProjectUses(known.project));
  const toast = notify(`${project.document.name} is now as ${file.name} has it`, { action: { label: "Undo", run: () => void bringProjectBack(record, tie, null, since).finally(letGo) }, onExpire: letGo });
  const stop = useDocumentStore.subscribe((state) => {
    if (state.history !== history) {
      stop();
      dismissToast(toast);
    }
  });

  return true;
}

/**
 * @description
 * Show the project of a file the user handed the editor.
 *
 * - A file of a project this browser does not have opens as a project of its own, tied to the file. It keeps the id the file says,
 *   so that a later version of the file is known to be of it,
 *   unless that id is of a project this version of the editor cannot read, which stays as it is.
 * - A file of a project this browser has goes back to that project when the two hold the same.
 * - When they do not, the user is asked which goes on. Either stays where it is until then, and they can have both.
 *
 * A file of text makes a project that is tied to no file. It goes back to the one it made before while that is as the file has it.
 *
 * The project being edited is left only once all of this is known, and is settled and kept first.
 *
 * @param file - The file, as it was read
 * @param filed - The project it holds
 * @returns A promise that settles with whether the project shows, which it does not when the user chose to stay
 */
export async function showFile(file: IOpenedFile, filed: IFiledProject): Promise<boolean> {
  const known = await findKnownProject(file, filed);
  const tie = tieTo(file, filed.project);

  if (known === null) {
    const id = await chooseId(filed);

    // Another window may have the project open, new and saved to the file, which the browser keeps nothing of yet.
    if (!await leaveProject() || !await claimProject(id, filed.project.document.name)) {
      return false;
    }

    const [, isKept] = await hasProject(id);

    // It was changed there until it was taken over: the project and its file are not the same anymore.
    if (id === filed.id && isKept === true) {
      return showFile(file, filed);
    }

    await showFiled(id, filed.project, tie);

    return true;
  }

  const isOpen = known.id === useProjectStore.getState().id;

  if (isSameProject(known.project, filed.project)) {
    const isShown = await goBack(known, tie);

    if (isOpen) {
      notify(`${known.project.document.name} is open already, just as ${file.name} has it`);
    }

    return isShown;
  }

  const answer = await useDialogStore.getState().ask(createVersionQuestion(file, filed.project, known.project, known.changedAt, known.isTied ? known.tie : null));

  if (answer === EAnswer.FIRST) {
    return goBack(known, tie);
  }

  if (answer === EAnswer.SECOND) {
    return takeFiled(known, file, filed.project);
  }

  if (answer !== EAnswer.ALTERNATIVE) {
    return false;
  }

  // The file goes to the other project. With the one it leaves open there is nothing to ask about it: saving there would write over what is being opened.
  if (!await leaveProject(known.isTied && isOpen)) {
    return false;
  }

  await showFiled(createId(), filed.project, tie);

  return true;
}

/**
 * @description
 * Add the project of a file to the projects of this browser without showing it, as one of several files that are opened at once.
 * A project this browser has is left alone, whether the two are the same or not: which goes on is only asked about a file that is opened.
 *
 * @param file - The file, as it was read
 * @param filed - The project it holds
 * @returns A promise that settles with what became of the file, or with the error that says why the project could not be kept
 */
export async function addFile(file: IOpenedFile, filed: IFiledProject): Promise<TResult<Error, TAdding>> {
  const known = await findKnownProject(file, filed);
  const tie = tieTo(file, filed.project);

  if (known !== null) {
    return [null, isSameProject(known.project, filed.project) ? EAdding.PRESENT : EAdding.DIFFERENT];
  }

  const id = await chooseId(filed);
  const [error, summary] = await writeProject(id, filed.project, Date.now());

  if (error !== null) {
    return [error, null];
  }

  useProjectStore.getState().keep(summary, null);

  if (tie !== null) {
    await keepTie(id, tie);
  }

  return [null, EAdding.ADDED];
}
