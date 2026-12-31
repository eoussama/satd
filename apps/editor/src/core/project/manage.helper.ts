import type { TNullable } from "@eoussama/core";

import type { IPictureRecord } from "../types/picture.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IProjectRecord } from "../types/storage.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { copyPicture, keepPicture, takePicture } from "../background/picture.helper.ts";
import { holdUntilGone } from "../cleaning/clean.helper.ts";
import { listProjectUses } from "../cleaning/uses.helper.ts";
import { COPY_SUFFIX, RECOVERED_SUFFIX } from "../consts/project.const.ts";
import { askFirst } from "../dialog/question.helper.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { deleteProject, readProjectRecord, toProjectRecord, writeProject, writeProjectRecord } from "../storage/projects.helper.ts";
import { deleteTie } from "../storage/ties.helper.ts";
import { openClosed, takeTabOut } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { isPinned, moveTab, pinTab } from "../tabs/pin.helper.ts";
import { endWork } from "../tabs/show.helper.ts";
import { changeKeeping, findWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createId, createPrefabId } from "../utils/id.ts";
import { claimProject } from "../window/claim.helper.ts";
import { holdProject, releaseProject } from "../window/hold.helper.ts";
import { keepEveryChange } from "./autosave.helper.ts";
import { announceUnkept } from "./failure.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { parseProject } from "./project.helper.ts";
import { showKept, showProject } from "./session.helper.ts";
import { isProjectKept, snapshotProject } from "./snapshot.helper.ts";
import { keepTie } from "./tie.helper.ts";



/**
 * @description
 * Open a project the browser keeps on a tab of its own. One that is open already is gone to, and one whose tab was closed is there again as it was,
 * with its history while there is nothing newer. When it cannot be opened that is said, and the one that is on stays on.
 *
 * @param id - The id of the project to open
 * @returns A promise that settles with whether the project shows
 */
export async function switchProject(id: string): Promise<boolean> {
  const { closed, tabs } = useTabsStore.getState();
  const next = useProjectStore.getState().projects.find(project => project.id === id);
  const shelved = closed.find(tab => tab.id === id);

  if (tabs.some(tab => tab.id === id)) {
    return goToTab(id);
  }

  if (next === undefined) {
    return false;
  }

  if (shelved !== undefined) {
    return openClosed(shelved);
  }

  if (!await claimProject(next.id, next.name)) {
    return false;
  }

  const isShown = await showKept(next.id, next.name);

  if (!isShown) {
    releaseProject(next.id);
  }

  return isShown;
}

/**
 * @description
 * Make a copy of the project being edited, under its name followed by "copy", and show the copy on a tab beside it.
 * A picture the project is laid over is copied with it.
 * The copy is kept in the browser first: when it cannot be, the project being edited stays and that is said.
 * The copy is tied to no file.
 *
 * @returns A promise that settles once the copy is shown, or could not be made
 */
export async function duplicateProject(): Promise<void> {
  endWork();

  const { id: from } = useProjectStore.getState();
  const project = snapshotProject();
  const copy = { ...project, document: renameDocument(project.document, `${project.document.name}${COPY_SUFFIX}`) };
  const id = project.editor.prefab === undefined ? createId() : createPrefabId();
  const [error, summary] = await writeProject(id, copy, Date.now());

  if (error !== null) {
    notify(`${project.document.name} could not be duplicated. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  // The copy is laid over a copy of the picture, which is kept before the copy is shown and looks for it.
  await copyPicture(from, id);

  useProjectStore.getState().keep(summary, null);
  showProject(id, copy, null, useTabsStore.getState().tabs.findIndex(tab => tab.id === from) + 1);
  notify(`Duplicated as ${copy.document.name}`);
}

/**
 * @description
 * Bring a project back as one of its own, under its name followed by "(recovered)", since what it was is another project by now.
 * A prefab comes back as a prefab, which is found elsewhere.
 *
 * @param record - The record of the project
 * @param project - The project in it
 * @param picture - The picture that was taken out of the browser with the project, or null when the browser may still have it
 * @returns A promise that settles once the project is among those of the browser, and that is said, or was said not to be
 */
async function bringBeside(record: IProjectRecord, project: IProject, picture: TNullable<IPictureRecord>): Promise<void> {
  const [id, itself, place] = project.editor.prefab === undefined
    ? [createId(), "a project of its own", "under Open recent in the File menu"]
    : [createPrefabId(), "a prefab of its own", "among your prefabs"];
  const name = `${project.document.name}${RECOVERED_SUFFIX}`;
  const [error, summary] = await writeProject(id, { ...project, document: renameDocument(project.document, name) }, Date.now());

  if (error !== null) {
    notify(`${record.name} could not be brought back. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  useProjectStore.getState().keep(summary, null);
  await (picture === null ? copyPicture(record.id, id) : keepPicture(id, picture));
  notify(`${record.name} was opened again or changed meanwhile, and stays as it is now. What you brought back is ${itself}, ${name}. It is ${place}.`, { tone: EToastTone.ERROR });
}

/**
 * @description
 * Bring a project back from the record that was made of it as it went, deleted or replaced by another version, and show it on its tab.
 * The picture it was laid over comes back with it, and so does what tied it to its file.
 *
 * It takes its place again only while that is as it was left. Someone may have opened the project from its file meanwhile,
 * in this window or in another, or gone on with the version that replaced it: it is then brought back beside that one,
 * as a project of its own, and that is said.
 *
 * @param record - The record of the project
 * @param tie - What tied it to its file, or null when it had none
 * @param picture - The picture that was taken out of the browser with the project, or null when it had none or still has it
 * @param since - When the browser kept what took its place, or null when nothing did
 * @param index - How many tabs are to stand before its own when it has none anymore, all of them unless given
 * @returns A promise that settles once the project is shown, or is a project of its own
 */
export async function bringProjectBack(record: IProjectRecord, tie: TNullable<IFileTie>, picture: TNullable<IPictureRecord>, since: TNullable<number>, index?: number): Promise<void> {
  const [problem, project] = parseProject(record.project);

  if (problem !== null) {
    notify(`${record.name} could not be brought back. ${problem.message}`, { tone: EToastTone.ERROR });

    return;
  }

  await keepEveryChange(record.id);

  const [, now] = await readProjectRecord(record.id);

  if ((now?.updatedAt ?? null) !== since || !await holdProject(record.id)) {
    await bringBeside(record, project, picture);

    return;
  }

  const [error, summary] = await writeProjectRecord(record);

  if (error === null) {
    useProjectStore.getState().keep(summary, null);
  }

  if (picture !== null) {
    await keepPicture(record.id, picture);
  }

  showProject(record.id, project, tie, index);

  if (error !== null) {
    announceUnkept(error.failure);
  }

  if (tie !== null) {
    await keepTie(record.id, tie);
  }
}

/**
 * @description
 * Tell what of a project is in no file it was saved to, and goes with it as it is deleted
 *
 * @param project - The project
 * @returns What goes with it, in a sentence after others, or nothing when a file holds all of it
 */
function describeGoing(project: IProject): string {
  const hasPicture = project.editor.background?.kind === EBackground.PICTURE;

  if (project.editor.customs.length > 0) {
    return ` ${hasPicture ? "The picture behind it and the" : "The"} files of its custom models are in no such file, and go with the project.`;
  }

  return hasPicture ? " The picture behind it is in no such file, and goes with the project." : "";
}

/**
 * @description
 * Ask before a project or a prefab is deleted, which the settings may have the editor do
 *
 * @param project - The project
 * @returns A promise that settles with whether it is to be deleted
 */
export async function askToDelete(project: IProject): Promise<boolean> {
  const { name } = project.document;
  const isPrefab = project.editor.prefab !== undefined;

  return await askFirst(EConfirmation.DELETE_PROJECT, {
    title: `Delete ${name}?`,
    message: isPrefab
      ? "The prefab is taken out of this browser. Its copies stay where they are, as plain groups, and a file it was saved to stays too."
      : `The project is taken out of this browser. A file it was saved to stays where it is.${describeGoing(project)}`,
    confirm: "Delete",
    destructive: true,
    alternative: null,
  }) === EAnswer.CONFIRM;
}

/**
 * @description
 * Delete a project that is open: take it out of the browser, and close its tab, which leaves the next one on, or a new project when there is no other.
 * The settings may have the editor ask first.
 * Either way a toast offers to bring the project back for a moment, as it was, with the picture it was laid over.
 * A file it was saved to stays where it is.
 * A project that could not be taken out of the browser stays, and that is said.
 *
 * @param id - The id of the project, which is the one being edited unless given
 * @returns A promise that settles once the project is deleted, or was not
 */
export async function removeProject(id: string = useProjectStore.getState().id): Promise<void> {
  const { id: on, projects } = useProjectStore.getState();
  const project = snapshotProject(id === on ? null : findWork(id));
  const { name } = project.document;
  const listed = projects.find(item => item.id === id);

  if (!await askToDelete(project)) {
    return;
  }

  // Whatever was being kept of the project is kept first, so that nothing writes it back once it is gone.
  await keepEveryChange(id);

  // Another tab can be gone to as this one goes, so all of it is about the project by its id.
  const work = findWork(id);

  if (work === null) {
    return;
  }

  const { kept: mark, file } = work.project;
  const kept = isProjectKept(id);
  const index = useTabsStore.getState().tabs.findIndex(tab => tab.id === id);
  const wasPinned = isPinned(id);
  const record = toProjectRecord(id, project, listed?.updatedAt ?? Date.now());

  // From here on nothing of the project is kept, whatever changes.
  changeKeeping(id, { away: null, file: null, kept: null });

  const [error] = kept ? await deleteProject(id) : [null];

  if (error !== null) {
    changeKeeping(id, { file, kept: mark ?? readProjectMark(work) });
    notify(`${name} could not be deleted. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  const picture = await takePicture(id);

  await deleteTie(id);
  useProjectStore.getState().forget(id);

  await takeTabOut(id, false);

  if (kept || project.document.textdraws.length > 0) {
    // What the project used stays in the browser for as long as the project can be brought back.
    const letGo = holdUntilGone(listProjectUses(project));

    const bringBack = async (): Promise<void> => {
      await bringProjectBack(record, file, picture, null, index);

      if (wasPinned) {
        pinTab(id, true);
        moveTab(id, index);
      }
    };

    notify(`Deleted ${name}`, { action: { label: "Undo", run: () => void bringBack().finally(letGo) }, onExpire: letGo });
  }
}
