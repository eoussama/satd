import type { TNullable } from "@eoussama/core";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IPictureRecord } from "../types/picture.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IProjectRecord } from "../types/storage.type.ts";

import { createDocument } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { copyPicture, keepPicture, loadPicture, takePicture } from "../background/picture.helper.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_DOCUMENT_NAME } from "../consts/document.const.ts";
import { PROJECT_FILE } from "../consts/file.const.ts";
import { COPY_SUFFIX } from "../consts/project.const.ts";
import { PENDING_STORAGE_KEY, PROJECT_STORAGE_KEY } from "../consts/storage.const.ts";
import { openCustoms } from "../custom/custom.helper.ts";
import { askFirst } from "../dialog/question.helper.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { openFile, readDroppedFile, readLaunchedFile } from "../file/file.helper.ts";
import { deleteProject, listProjects, parseAsideProject, readProject, toProjectRecord, writeProject, writeProjectRecord } from "../storage/projects.helper.ts";
import { readStorage, removeStorage, writeStorage } from "../storage/storage.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";
import { keepProject } from "./autosave.helper.ts";
import { settleFile } from "./file.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { createProject, parseProject } from "./project.helper.ts";
import { isProjectKept, snapshotProject } from "./snapshot.helper.ts";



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
 * what it has hidden and locked, its target screen, its camera, what its screen shows behind the TextDraws, its custom models and how it is exported.
 * A project that says no screen is laid out at the one the settings start a project with, one that says no camera
 * is shown whole, and one that says nothing of what is behind its TextDraws is shown over black.
 * The browser is told which project is open, so that the editor opens with it the next time.
 * Whatever was said of the saving of the project that was there is no longer said: it is not this one's.
 * A project that is laid over a picture has the one the browser keeps for it shown behind its TextDraws once it is read.
 *
 * @param id - The id of the project
 * @param project - The project
 * @param file - The file it was read from, or null when it was not read from one
 */
export function showProject(id: string, project: IProject, file: TNullable<IOpenedFile> = null): void {
  const { open, settle, report } = useProjectStore.getState();
  const { document, editor } = project;

  open(id);
  report(ESaveStatus.SAVED);
  // The worker is handed the custom models before the document asks for a preview of one.
  void openCustoms(editor.customs);
  useDocumentStore.getState().open(document, editor.hidden, editor.locked);
  useViewStore.getState().restore(editor.screen ?? useSettingsStore.getState().settings.editor.screen, editor.camera, editor.background ?? DEFAULT_BACKGROUND);
  useExportStore.getState().open(editor.export);

  const mark = readProjectMark();

  settle(mark, file === null ? null : { name: file.name, handle: file.handle, mark });
  writeStorage(PROJECT_STORAGE_KEY, id);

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
 * @returns A promise that settles with whether the project is shown
 */
async function showKept(id: string, name: string): Promise<boolean> {
  const [error, kept] = await readProject(id);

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
  showProject(id, kept.project);

  return true;
}

/**
 * @description
 * Move the project that was put aside as the window was last left into the database, where the projects are kept.
 * It is what the window had that the database did not have yet. It is left aside when the database does not take it,
 * to be moved the next time. It is not moved over a version the database keeps later than the window knew of,
 * which another window kept: that one is the project now, and what was put aside is let go of.
 *
 * @returns A promise that settles with the record that was put aside, or with null when none was
 */
async function takeAside(): Promise<TNullable<IProjectRecord>> {
  const aside = readStorage(PENDING_STORAGE_KEY, parseAsideProject);

  if (aside === null) {
    return null;
  }

  const [error] = await writeProjectRecord(aside.record, aside.since);

  if (error === null || error.failure === EStorageFailure.ELSEWHERE) {
    removeStorage(PENDING_STORAGE_KEY);
  }

  return aside.record;
}

/**
 * @description
 * Open the editor's session, before the editor shows: list the projects the browser keeps, and show the one that was open.
 * What the window was last left with and the database did not have yet is moved to the database first.
 * With no project that was open, or one the browser never came to keep, a new project is shown under the id that was open.
 * When the project that was open cannot be read, it is left where it is and said so, and a new one is shown beside it.
 * In a browser that keeps nothing the editor opens all the same, with what was put aside when there is any,
 * and says that nothing is kept.
 *
 * @returns A promise that settles once a project is shown
 */
export async function restoreSession(): Promise<void> {
  const { list, report } = useProjectStore.getState();
  const id = readStorage(PROJECT_STORAGE_KEY, readId);
  const aside = await takeAside();
  const [error, projects] = await listProjects();

  if (error !== null) {
    const [, project] = aside !== null && aside.id === id ? parseProject(aside.project) : [null, null];

    showProject(id ?? createId(), project ?? createProject(createDocument({ name: DEFAULT_DOCUMENT_NAME })));
    report(ESaveStatus.FAILED, error.failure);

    return;
  }

  list(projects);

  const open = projects.find(project => project.id === id);

  if (open === undefined) {
    startProject(id ?? createId());
  }
  else if (!await showKept(open.id, open.name)) {
    startProject();
  }
}

/**
 * @description
 * Get ready to leave the project being edited for another: its file is settled first, which the user may stop at,
 * and what the browser has yet to keep of it is kept
 *
 * @returns A promise that settles with whether the project can be left
 */
export async function leaveProject(): Promise<boolean> {
  if (!await settleFile()) {
    return false;
  }

  await keepProject();

  return true;
}

/**
 * @description
 * Leave the project being edited for a new one. Its file is settled and what the browser has yet to keep of it is kept first.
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

  if (id !== current && next !== undefined && await leaveProject()) {
    await showKept(next.id, next.name);
  }
}

/**
 * @description
 * Show the project of a file the user handed the editor, as a project of its own among those the browser keeps,
 * tied to the file. The file is not trusted: one that is not a project is refused, with what is wrong with it,
 * and nothing changes. The project being edited is left only once the file was read, and is settled and kept first.
 *
 * @param file - The file, as it was read
 * @returns A promise that settles once the project is shown, was refused, or the user chose to stay
 */
async function showFile(file: IOpenedFile): Promise<void> {
  const [problem, project] = parseProject(file.text);

  if (problem !== null) {
    notify(`${file.name} was not opened. ${problem.message}`, { tone: EToastTone.ERROR });

    return;
  }

  if (!await leaveProject()) {
    return;
  }

  const id = createId();

  showProject(id, project, file);

  // The project is kept at once and not at its first change: it is someone's work, already.
  // What it holds is noted before the browser is asked, so that what changes while the browser writes is still to be kept.
  const mark = readProjectMark();
  const [error, summary] = await writeProject(id, snapshotProject(), Date.now());

  if (error === null) {
    useProjectStore.getState().keep(summary, mark);
  }
  else {
    useProjectStore.getState().report(ESaveStatus.FAILED, error.failure);
  }
}

/**
 * @description
 * Ask the user for a project file, and show its project. A file that cannot be read is said so.
 *
 * @returns A promise that settles once the project is shown, the file was refused, or the user gave up
 */
export async function openProjectFile(): Promise<void> {
  const [error, file] = await openFile(PROJECT_FILE);

  if (error !== null) {
    notify(`The file could not be read. ${error.message}`, { tone: EToastTone.ERROR });
  }
  else if (file !== null) {
    await showFile(file);
  }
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
  const [error, file] = await readLaunchedFile(handle);

  if (error !== null) {
    notify(`The file could not be read. ${error.message}`, { tone: EToastTone.ERROR });
  }
  else if (file !== null) {
    await showFile(file);
  }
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
  const [error, file] = await readDroppedFile(transfer);

  if (error !== null) {
    notify(`The file could not be read. ${error.message}`, { tone: EToastTone.ERROR });
  }
  else if (file !== null) {
    await showFile(file);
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
 * Bring back a project that was deleted, from the record that was made of it as it went, and show it.
 * The picture it was laid over comes back with it.
 *
 * @param record - The record of the project
 * @param picture - The picture that was taken out of the browser with the project, or null when it had none
 * @returns A promise that settles once the project is shown
 */
async function undeleteProject(record: IProjectRecord, picture: TNullable<IPictureRecord>): Promise<void> {
  const [problem, project] = parseProject(record.project);

  if (problem !== null) {
    notify(`${record.name} could not be brought back. ${problem.message}`, { tone: EToastTone.ERROR });

    return;
  }

  await keepProject();

  const [error, summary] = await writeProjectRecord(record);

  // A browser that failed to take the project back still shows it: it is kept again at its next change, or said not to be.
  if (error === null) {
    useProjectStore.getState().keep(summary, null);
  }

  if (picture !== null) {
    await keepPicture(record.id, picture);
  }

  showProject(record.id, project);
}

/**
 * @description
 * Delete the project being edited: take it out of the browser, and show in its place the project that was edited last
 * before it, or a new one when there is no other. The settings may have the editor ask first.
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
    message: "The project is taken out of this browser. A file it was saved to stays where it is.",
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

  const [next] = projects.filter(item => item.id !== id);
  const picture = await takePicture(id);

  forget(id);

  if (next === undefined || !await showKept(next.id, next.name)) {
    startProject();
  }

  if (kept || project.document.textdraws.length > 0) {
    notify(`Deleted ${name}`, { action: { label: "Undo", run: () => void undeleteProject(record, picture) } });
  }
}
