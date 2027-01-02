import type { TNullable } from "@eoussama/core";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IFiledProject, IProject } from "../types/project.type.ts";
import type { IFileTie } from "../types/tie.type.ts";
import type { IKnownProject } from "./known.helper.ts";

import { isolate, t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { holdUntilGone } from "../cleaning/clean.helper.ts";
import { listProjectUses } from "../cleaning/uses.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { takeForeign } from "../export/trust.helper.ts";
import { isSheetFile } from "../sheet/open.helper.ts";
import { hasProject, readProjectRecord, toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { addTab } from "../tabs/going.helper.ts";
import { changeKeeping, findWork } from "../tabs/work.helper.ts";
import { dismissToast, notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";
import { joinNames } from "../utils/names.ts";
import { claimProject } from "../window/claim.helper.ts";
import { holdProject } from "../window/hold.helper.ts";
import { isSameProject } from "./content.helper.ts";
import { findKnownProject } from "./known.helper.ts";
import { bringProjectBack, switchProject } from "./manage.helper.ts";
import { showAndKeep } from "./show.helper.ts";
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
 * Go back to a project this browser has, from a file that is of it, and tie the project to that file.
 * The way back to the file is not given up for one that came without: as far as anyone can tell it is the same file.
 * A file of text ties nothing, and the project stays tied to what it was.
 *
 * @param known - The project
 * @param file - What ties it to the file, or null when nothing does
 * @returns A promise that settles with whether the project shows, which it does not when another window has it and is to go on with it
 */
async function goBack(known: IKnownProject, file: TNullable<IFileTie>): Promise<boolean> {
  const { id } = known;
  const tie = file?.handle === null && known.tie?.name === file.name && known.tie.text === file.text ? known.tie : file;

  if (!await switchProject(id)) {
    return false;
  }

  if (tie !== null) {
    changeKeeping(id, { file: toProjectFile(tie) });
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
 * @returns A promise that settles with whether the version of the file shows, which it does not when another window has the project and is to go on with it
 */
async function takeFiled(known: IKnownProject, file: IOpenedFile, project: IProject): Promise<boolean> {
  const { id, tie } = known;
  const isLoaded = findWork(id) !== null;

  if (!await claimProject(id, known.project.document.name)) {
    return false;
  }

  // Another window may have gone on with the project while the user was asked: what is brought back is what it was last.
  const [, kept] = isLoaded ? [null, null] : await readProjectRecord(id);
  const record = kept ?? toProjectRecord(id, known.project, known.changedAt);

  await showAndKeep(id, project, toFileTie(file, project));

  const { history } = useDocumentStore.getState();
  const since = useProjectStore.getState().projects.find(listed => listed.id === id)?.updatedAt ?? null;
  const letGo = holdUntilGone(listProjectUses(known.project));
  const toast = notify(t("project.nameIsNowAsName2HasIt", { name: project.document.name, name2: file.name }), { action: { label: t("common.undo"), run: () => void bringProjectBack(record, tie, null, since).finally(letGo) }, onExpire: letGo });
  const stop = useDocumentStore.subscribe((state) => {
    // A document that changes because another project is gone to is none of this one.
    if (useProjectStore.getState().id === id && state.history !== history) {
      stop();
      dismissToast(toast);
    }
  });

  return true;
}

/**
 * @description
 * Say what of a file is not as it says: that an export does not run the code it brought along, and that it declares its variables all the same, each with where that is changed
 *
 * @param filed - The project, as the file has it
 * @param project - The project, as it was taken
 * @param acts - The functions it calls and the variables it changes, or nothing where there is none to tell of
 */
function tellHeld(filed: IProject, project: IProject, acts: ReadonlyArray<string>): void {
  if (acts.length > 0) {
    notify(t("project.nameHasValuesThatNeedCode", { name: project.document.name, calls: joinNames(acts.map(isolate)), option: t("common.computedValues") }));
  }

  if (filed.editor.export?.pawn.declarations === false && project.editor.export?.pawn.declarations === true) {
    notify(t("project.nameDeclaresItsVariables", { name: project.document.name, option: t("common.declarations") }));
  }
}

/**
 * @description
 * Show the project of a file the user handed the editor, on a tab of its own.
 *
 * - A file of a project this browser does not have opens as a project of its own, tied to the file. It keeps the id the file says,
 *   so that a later version of the file is known to be of it,
 *   unless that id is of a project this version of the editor cannot read, which stays as it is.
 * - A file of a project this browser has goes back to that project when the two hold the same, to its tab when it is open.
 * - When they do not, the user is asked which goes on. Either stays where it is until then, and they can have both.
 *
 * A file of text makes a project that is tied to no file. It goes back to the one it made before while that is as the file has it.
 *
 * @param file - The file, as it was read
 * @param filed - The project it holds
 * @returns A promise that settles with whether the project shows, which it does not when the user chose otherwise
 */
export async function showFile(file: IOpenedFile, filed: IFiledProject): Promise<boolean> {
  const known = await findKnownProject(file, filed);
  const [project, acts] = takeForeign(filed.project, known?.project);
  const tie = tieTo(file, project);

  if (known === null) {
    const id = await chooseId(filed);

    // Another window may have the project open, new and saved to the file, which the browser keeps nothing of yet.
    if (!await claimProject(id, filed.project.document.name)) {
      return false;
    }

    const [, isKept] = await hasProject(id);

    // It was changed there until it was taken over: the project and its file are not the same anymore.
    if (id === filed.id && isKept === true) {
      return showFile(file, filed);
    }

    await showAndKeep(id, project, tie);
    tellHeld(filed.project, project, acts);

    return true;
  }

  const isOn = known.id === useProjectStore.getState().id;

  if (isSameProject(known.project, project)) {
    const isShown = await goBack(known, tie);

    // Nothing is seen to change then.
    if (isOn) {
      notify(t("project.nameIsOpenAlreadyJustAsName2", { name: known.project.document.name, name2: file.name }));
    }

    return isShown;
  }

  const answer = await useDialogStore.getState().ask(createVersionQuestion(file, project, known.project, known.changedAt, known.isTied ? known.tie : null));

  if (answer === EAnswer.FIRST) {
    return goBack(known, tie);
  }

  if (answer === EAnswer.SECOND) {
    const isTaken = await takeFiled(known, file, project);

    if (isTaken) {
      tellHeld(filed.project, project, acts);
    }

    return isTaken;
  }

  if (answer !== EAnswer.ALTERNATIVE) {
    return false;
  }

  await showAndKeep(createId(), project, tie);
  tellHeld(filed.project, project, acts);

  return true;
}

/**
 * @description
 * Open the project of a file on a tab of its own without going to it, as one of several files that are opened at once.
 * It is only done where there is nothing to ask or to change: the browser has nothing of it yet and takes it, or has it just as the file does and knows the file,
 * and no other window has it open.
 *
 * @param file - The file, as it was read
 * @param filed - The project it holds
 * @returns A promise that settles with whether the project is open. One that is not is to be shown for it.
 */
export async function openBehind(file: IOpenedFile, filed: IFiledProject): Promise<boolean> {
  const known = await findKnownProject(file, filed);
  const [project, acts] = takeForeign(filed.project, known?.project);
  const { name } = project.document;
  const tie = tieTo(file, project);

  if (known !== null) {
    const isOpen = (known.isTied || tie === null) && isSameProject(known.project, project) && await holdProject(known.id);

    if (isOpen) {
      addTab(known.id, name);
    }

    return isOpen;
  }

  const id = await chooseId(filed);
  const [error, summary] = await holdProject(id) ? await writeProject(id, project, Date.now()) : [null, null];

  if (error !== null || summary === null) {
    return false;
  }

  useProjectStore.getState().keep(summary, null);

  if (tie !== null) {
    await keepTie(id, tie);
  }

  addTab(id, name);
  tellHeld(filed.project, project, acts);

  return true;
}
