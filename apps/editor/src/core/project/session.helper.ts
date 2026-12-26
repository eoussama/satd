import type { TNullable } from "@eoussama/core";

import type { IPictureRecord } from "../types/picture.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IProjectRecord, IProjectSummary } from "../types/storage.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { createDocument } from "@satd/model";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { copyPicture, keepPicture, loadPicture, takePicture } from "../background/picture.helper.ts";
import { holdUntilGone } from "../cleaning/clean.helper.ts";
import { listProjectUses } from "../cleaning/uses.helper.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_DOCUMENT_NAME } from "../consts/document.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { COPY_SUFFIX, RECOVERED_SUFFIX } from "../consts/project.const.ts";
import { PENDING_STORAGE_KEY, PROJECT_STORAGE_KEY } from "../consts/storage.const.ts";
import { HOLD_WAIT } from "../consts/window.const.ts";
import { openCustoms } from "../custom/custom.helper.ts";
import { askFirst } from "../dialog/question.helper.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { deleteProject, listProjects, parseAsideProject, readProject, readProjectRecord, toProjectRecord, writeProject, writeProjectRecord } from "../storage/projects.helper.ts";
import { listStorage, readStorage, removeStorage, writeStorage } from "../storage/storage.helper.ts";
import { deleteTie, readTie } from "../storage/ties.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";
import { claimProject } from "../window/claim.helper.ts";
import { joinWindows } from "../window/company.helper.ts";
import { holdProject, isHeld, releaseOthers, releaseProject } from "../window/hold.helper.ts";
import { hasOnlyHere, keepEveryChange, keepProject } from "./autosave.helper.ts";
import { isSameProject } from "./content.helper.ts";
import { announceFailure, announceUnkept } from "./failure.helper.ts";
import { saveProjectFile, settleFile } from "./file.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { createProject, parseProject } from "./project.helper.ts";
import { isProjectKept, snapshotProject } from "./snapshot.helper.ts";
import { keepTie, toProjectFile } from "./tie.helper.ts";



/**
 * @description
 * Read the id of the project that was open from what the browser kept of it
 *
 * @param value - What the browser kept
 * @returns The id, or null if nothing that can be one was kept
 */
function readId(value: unknown): TNullable<string> {
  return typeof value === "string" && value !== "" ? value : null;
}

/**
 * @description
 * Show a project in the editor, in place of the one that is there: its document with a history that starts anew,
 * what it has hidden and locked, its target screen, its camera, what its screen shows behind the TextDraws, the color what a player points at takes,
 * its custom models, how it is exported and the text it is written as.
 * A project that says no screen is laid out at the one the settings start a project with, one that says no camera
 * is shown whole, and one that says nothing of what is behind its TextDraws is shown over black.
 * The browser is told which project is open, so that the editor opens with it the next time, and other windows are kept from editing it.
 * Whoever shows a project that another window may have claims it first.
 * Whatever was said of the saving of the project that was there is no longer said: it is not this one's.
 * A project that is laid over a picture has the one the browser keeps for it shown behind its TextDraws once it is read.
 * One that is tied to a file says from the start whether the file has it as it is.
 *
 * @param id - The id of the project
 * @param project - The project
 * @param tie - What ties it to a file, or null when it has none
 */
export function showProject(id: string, project: IProject, tie: TNullable<IFileTie> = null): void {
  const { open, settle, report } = useProjectStore.getState();
  const { document, editor } = project;

  open(id);
  releaseOthers(id);
  void holdProject(id);
  report(ESaveStatus.SAVED);
  // The worker is handed the custom models before the document asks for a preview of one.
  void openCustoms(editor.customs);
  // The text is there before the document, which is told of as soon as it is another.
  useSheetStore.getState().open(editor.sheet);
  useDocumentStore.getState().open(document, editor.hidden, editor.locked);
  useViewStore.getState().restore(
    editor.screen ?? useSettingsStore.getState().settings.editor.screen,
    editor.camera,
    editor.background ?? DEFAULT_BACKGROUND,
    editor.hoverColor ?? DEFAULT_HOVER_COLOR,
  );
  useExportStore.getState().open(editor.export);

  settle(readProjectMark(), tie === null ? null : toProjectFile(tie));
  writeStorage(PROJECT_STORAGE_KEY, id);
  writeStorage(PROJECT_STORAGE_KEY, id, EStorageArea.WINDOW);

  // The picture a project is laid over is not in the project: it is read from the browser, and shows when it arrives.
  if (editor.background?.kind === EBackground.PICTURE) {
    void loadPicture(id);
  }
  else {
    usePictureStore.getState().show(null);
  }
}

/**
 * @description
 * Show a new project in the editor: an empty document under the default name, laid out at the screen the settings
 * start a project with. The browser keeps nothing of it until it is changed.
 *
 * @param id - The id of the project, one of its own unless given
 */
export function startProject(id: string = createId()): void {
  showProject(id, createProject(createDocument({ name: DEFAULT_DOCUMENT_NAME })));
}

/**
 * @description
 * Show a project the browser keeps, and say so when it cannot be: one that cannot be read is left where it is,
 * and one that is gone is taken out of the list.
 *
 * @param id - The id of the project
 * @param name - What the project is called, to say which could not be opened
 * @param given - What ties the project to its file, which is what the browser keeps of that unless given
 * @returns A promise that settles with whether the project is shown
 */
export async function showKept(id: string, name: string, given: TNullable<IFileTie> = null): Promise<boolean> {
  const [error, kept] = await readProject(id);
  const [, tie] = given === null ? await readTie(id) : [null, given];

  if (error !== null) {
    notify(`${name} could not be opened. ${error.message}`, { tone: EToastTone.ERROR });

    return false;
  }

  if (kept === null) {
    useProjectStore.getState().forget(id);
    notify(`${name} could not be opened. This browser no longer keeps it.`, { tone: EToastTone.ERROR });

    return false;
  }

  // The project may have been kept by another window since it was listed: what the lists show of it is what was just read.
  useProjectStore.getState().keep(kept.summary, null);
  showProject(id, kept.project, tie);

  return true;
}

/**
 * @description
 * Take what was put aside of a project that the database keeps a later version of, which another window kept:
 * the changes would be lost with it. When the database has them already nothing is, as when the window was gone
 * before it heard that they were kept. Otherwise they become a project of their own, and that is said.
 *
 * @param record - The record that was put aside
 * @returns A promise that settles with whether nothing of it is lost
 */
async function recover(record: IProjectRecord): Promise<boolean> {
  const [, kept] = await readProject(record.id);
  const [, project] = parseProject(record.project);

  if (project === null) {
    return false;
  }

  if (kept !== null && isSameProject(kept.project, project)) {
    return true;
  }

  const name = `${project.document.name}${RECOVERED_SUFFIX}`;
  const [error] = await writeProject(createId(), { ...project, document: renameDocument(project.document, name) }, record.updatedAt);

  if (error === null) {
    notify(`The last changes to ${record.name} in a window that was closed were not in the project, which another window had gone on with. They are kept as a project of their own, ${name}.`, { tone: EToastTone.ERROR });
  }

  return error === null;
}

/**
 * @description
 * Move the projects that were put aside as their windows were last left into the database, where the projects are kept.
 * They are what the windows had that the database did not have yet. One the database does not take is left aside,
 * to be moved the next time, and so is one another window has, which moves it by itself.
 * None is moved over a version the database keeps later than its window knew of.
 *
 * @param id - The id of the project the editor opens with, or null
 * @returns A promise that settles with the record that was put aside of that project, or with null when none was
 */
async function takeAsides(id: TNullable<string>): Promise<TNullable<IProjectRecord>> {
  let own: TNullable<IProjectRecord> = null;

  for (const key of listStorage(PENDING_STORAGE_KEY)) {
    const aside = readStorage(key, parseAsideProject);

    // One this build cannot read is of a newer one, which can.
    if (aside === null) {
      continue;
    }

    const { record, since } = aside;
    const wasHeld = isHeld(record.id);

    if (!await holdProject(record.id)) {
      continue;
    }

    own = record.id === id ? record : own;

    const [error] = await writeProjectRecord(record, since);

    if (error === null || (error.failure === EStorageFailure.ELSEWHERE && await recover(record))) {
      removeStorage(key);
    }

    if (!wasHeld) {
      releaseProject(record.id);
    }
  }

  return own;
}

/**
 * @description
 * Find the first of some projects that no other window has, and hold it for this one
 *
 * @param projects - What the lists show of the projects
 * @returns A promise that settles with the project, or with null when other windows have them all
 */
async function findFree(projects: ReadonlyArray<IProjectSummary>): Promise<TNullable<IProjectSummary>> {
  for (const project of projects) {
    if (await holdProject(project.id)) {
      return project;
    }
  }

  return null;
}

/**
 * @description
 * Open the editor's session, before the editor shows: list the projects the browser keeps, and show the one that was open.
 * A window that is reloaded has its own project back, and a new one opens with the one that was opened last in any.
 * What the windows were last left with and the database did not have yet is moved to the database first.
 * With one that was open and the browser never came to keep, a new project is shown under its id. With none known to have been open
 * the one that was edited last is shown, and a new one when there is none.
 * A project another window has is shown as it is kept, and is not edited here until it is taken over.
 * When the project that was open cannot be read, it is left where it is and said so, and a new one is shown beside it.
 * In a browser that keeps nothing the editor opens all the same, with what was put aside when there is any,
 * and says that nothing is kept.
 *
 * @returns A promise that settles once a project is shown
 */
export async function restoreSession(): Promise<void> {
  await joinWindows();

  const { list, report, leave } = useProjectStore.getState();
  const id = readStorage(PROJECT_STORAGE_KEY, readId, EStorageArea.WINDOW) ?? readStorage(PROJECT_STORAGE_KEY, readId);
  const isOurs = id === null || await holdProject(id, { wait: HOLD_WAIT });
  const aside = await takeAsides(id);
  const [error, projects] = await listProjects();

  if (error !== null) {
    const [, project] = aside === null ? [null, null] : parseProject(aside.project);

    showProject(isOurs ? id ?? createId() : createId(), project ?? createProject(createDocument({ name: DEFAULT_DOCUMENT_NAME })));
    report(ESaveStatus.FAILED, error.failure);
    announceFailure(error.failure, project !== null);

    return;
  }

  list(projects);

  // A browser that broke down before it noted which project was open knows of none: the one that was edited last is the likeliest.
  const open = id === null ? await findFree(projects) : projects.find(project => project.id === id);

  if (open === undefined || open === null) {
    startProject(isOurs ? id ?? createId() : createId());
  }
  else if (!await showKept(open.id, open.name)) {
    startProject();
  }
  else if (!isOurs) {
    leave(EAway.ELSEWHERE);
  }
}

/**
 * @description
 * Get ready to leave the project being edited for another: what the browser has yet to keep of it is kept,
 * and its file is settled, which the user may stop at. Changes the browser could not keep, and no file has, would be lost
 * with the project: the user is asked to save them to a file first, whatever the settings say of asking.
 *
 * @param isFileGiven - Whether the file of the project goes to another one, so that nothing is saved to it or asked about it, which it does not unless given
 * @returns A promise that settles with whether the project can be left
 */
export async function leaveProject(isFileGiven: boolean = false): Promise<boolean> {
  await keepEveryChange();

  if (!hasOnlyHere()) {
    return isFileGiven || settleFile();
  }

  const answer = await useDialogStore.getState().ask({
    title: `Save ${useDocumentStore.getState().history.present.state.name} to a file first?`,
    message: "This browser could not keep your last changes to it, and no file has them. They are lost once you leave the project.",
    confirm: "Save to a file",
    destructive: false,
    alternative: "Leave without them",
  });

  return answer === EAnswer.CONFIRM ? saveProjectFile(isFileGiven) : answer === EAnswer.ALTERNATIVE;
}

/**
 * @description
 * Leave the project being edited for a new one. What the browser has yet to keep of it is kept and its file is settled first.
 *
 * @returns A promise that settles once the new project is shown, or the user chose to stay
 */
export async function newProject(): Promise<void> {
  if (await leaveProject()) {
    startProject();
  }
}

/**
 * @description
 * Leave the project being edited for another one the browser keeps. Its file is settled and what the browser has yet
 * to keep of it is kept first. When the other cannot be opened, the project being edited stays.
 *
 * @param id - The id of the project to open
 * @returns A promise that settles once the project is shown, could not be, or the user chose to stay
 */
export async function switchProject(id: string): Promise<void> {
  const { id: current, projects } = useProjectStore.getState();
  const next = projects.find(project => project.id === id);

  if (id !== current && next !== undefined && await leaveProject() && await claimProject(next.id, next.name)) {
    await showKept(next.id, next.name);
  }
}

/**
 * @description
 * Make a copy of the project being edited, under its name followed by "copy", and show the copy.
 * A picture the project is laid over is copied with it.
 * The copy is kept in the browser first: when it cannot be, the project being edited stays and that is said.
 * The copy is tied to no file, so the file of the project being left is settled first.
 *
 * @returns A promise that settles once the copy is shown, could not be made, or the user chose to stay
 */
export async function duplicateProject(): Promise<void> {
  if (!await leaveProject()) {
    return;
  }

  const project = snapshotProject();
  const copy = { ...project, document: renameDocument(project.document, `${project.document.name}${COPY_SUFFIX}`) };
  const id = createId();
  const [error, summary] = await writeProject(id, copy, Date.now());

  if (error !== null) {
    notify(`${project.document.name} could not be duplicated. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  // The copy is laid over a copy of the picture, which is kept before the copy is shown and looks for it.
  await copyPicture(useProjectStore.getState().id, id);

  useProjectStore.getState().keep(summary, null);
  showProject(id, copy);
  notify(`Duplicated as ${copy.document.name}`);
}

/**
 * @description
 * Bring a project back as one of its own, under its name followed by "(recovered)", since what it was is another project by now
 *
 * @param record - The record of the project
 * @param project - The project in it
 * @param picture - The picture that was taken out of the browser with the project, or null when the browser may still have it
 * @returns A promise that settles once the project is among those of the browser, and that is said, or was said not to be
 */
async function bringBeside(record: IProjectRecord, project: IProject, picture: TNullable<IPictureRecord>): Promise<void> {
  const id = createId();
  const name = `${project.document.name}${RECOVERED_SUFFIX}`;
  const [error, summary] = await writeProject(id, { ...project, document: renameDocument(project.document, name) }, Date.now());

  if (error !== null) {
    notify(`${record.name} could not be brought back. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  useProjectStore.getState().keep(summary, null);
  await (picture === null ? copyPicture(record.id, id) : keepPicture(id, picture));
  notify(`${record.name} was opened again or changed meanwhile, and stays as it is now. What you brought back is a project of its own, ${name}. It is under Open recent in the document menu.`, { tone: EToastTone.ERROR });
}

/**
 * @description
 * Bring a project back from the record that was made of it as it went, deleted or replaced by another version, and show it.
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
 * @returns A promise that settles once the project is shown, or the user stayed with the one that is open, and was said where this one is
 */
export async function bringProjectBack(record: IProjectRecord, tie: TNullable<IFileTie>, picture: TNullable<IPictureRecord>, since: TNullable<number>): Promise<void> {
  const [problem, project] = parseProject(record.project);

  if (problem !== null) {
    notify(`${record.name} could not be brought back. ${problem.message}`, { tone: EToastTone.ERROR });

    return;
  }

  await keepProject();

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

  // The project that is open is another one, unless this one takes the place of its own other version.
  if (useProjectStore.getState().id !== record.id && !await leaveProject()) {
    releaseProject(record.id);

    if (error === null) {
      notify(`${record.name} is back among your projects. It is under Open recent in the document menu.`);
    }
    else {
      notify(`${record.name} is not back yet. ${error.message}`, { tone: EToastTone.ERROR, action: { label: "Show it", run: () => void bringProjectBack(record, tie, picture, since) } });
    }

    return;
  }

  showProject(record.id, project, tie);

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
 * Delete the project being edited: take it out of the browser, and show in its place the project that was edited last
 * before it and no other window has, or a new one when there is none. The settings may have the editor ask first.
 * Either way a toast offers to bring the project back for a moment, as it was, with the picture it was laid over.
 * A file it was saved to stays where it is.
 * A project that could not be taken out of the browser stays, and that is said.
 *
 * @returns A promise that settles once the project is deleted, or was not
 */
export async function removeProject(): Promise<void> {
  const { id, projects } = useProjectStore.getState();
  const project = snapshotProject();
  const { name } = project.document;
  const listed = projects.find(item => item.id === id);

  const answer = await askFirst(EConfirmation.DELETE_PROJECT, {
    title: `Delete ${name}?`,
    message: `The project is taken out of this browser. A file it was saved to stays where it is.${describeGoing(project)}`,
    confirm: "Delete",
    destructive: true,
    alternative: null,
  });

  if (answer !== EAnswer.CONFIRM) {
    return;
  }

  // Whatever was being kept of the project is kept first, so that nothing writes it back once it is gone.
  await keepProject();

  const { kept: mark, file, open, settle, forget } = useProjectStore.getState();
  const kept = isProjectKept();
  const record = toProjectRecord(id, project, listed?.updatedAt ?? Date.now());

  // From here on nothing of the project is kept, whatever changes.
  open(id);

  const [error] = kept ? await deleteProject(id) : [null];

  if (error !== null) {
    settle(mark ?? readProjectMark(), file);
    notify(`${name} could not be deleted. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  const picture = await takePicture(id);

  await deleteTie(id);
  forget(id);

  const next = await findFree(projects.filter(item => item.id !== id));

  if (next === null || !await showKept(next.id, next.name)) {
    startProject();
  }

  if (kept || project.document.textdraws.length > 0) {
    // What the project used stays in the browser for as long as the project can be brought back.
    const letGo = holdUntilGone(listProjectUses(project));

    notify(`Deleted ${name}`, { action: { label: "Undo", run: () => void bringProjectBack(record, file, picture, null).finally(letGo) }, onExpire: letGo });
  }
}
