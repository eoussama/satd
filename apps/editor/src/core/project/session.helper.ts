import type { TNullable, TResult } from "@eoussama/core";

import type { TStorageFailure } from "../enums/storage-failure.enum.ts";
import type { StorageError } from "../errors/storage.error.ts";
import type { IProject } from "../types/project.type.ts";
import type { IProjectRecord, IProjectSummary } from "../types/storage.type.ts";
import type { ITab, ITabRecord } from "../types/tab.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { copyPicture, givePicture, loadPicture } from "../background/picture.helper.ts";
import { DEFAULT_BACKGROUND, NEW_PICTURE_ID } from "../consts/background.const.ts";
import { DEFAULT_DOCUMENT_NAME } from "../consts/document.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { RECOVERED_SUFFIX } from "../consts/project.const.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { EMPTY_STORAGE_KEY, PENDING_STORAGE_KEY } from "../consts/storage.const.ts";
import { HOLD_WAIT } from "../consts/window.const.ts";
import { openCustoms } from "../custom/custom.helper.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { isFirstUse } from "../setup/setup.helper.ts";
import { listProjects, parseAsideProject, readProject, writeProject, writeProjectRecord } from "../storage/projects.helper.ts";
import { listStorage, readStorage, removeStorage } from "../storage/storage.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { handBack } from "../tabs/keeper.helper.ts";
import { keepTabs, readTabs } from "../tabs/record.helper.ts";
import { isGivingWay, readName, showOnTab } from "../tabs/show.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { changeAtOnce } from "../utils/at-once.ts";
import { createId, createPrefabId } from "../utils/id.ts";
import { tellWindows } from "../window/channel.helper.ts";
import { joinWindows } from "../window/company.helper.ts";
import { holdProject, isHeld, releaseProject } from "../window/hold.helper.ts";
import { isSameProject } from "./content.helper.ts";
import { announceFailure } from "./failure.helper.ts";
import { listPlain } from "./kind.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { createNewProject } from "./new.helper.ts";
import { parseProject } from "./project.helper.ts";
import { toProjectFile } from "./tie.helper.ts";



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
 * Show a project on a tab of its own, or on the one it has: its document with a history that starts anew,
 * what it has hidden and locked, its target screen, its camera, what its screen shows behind the TextDraws, the color what a player points at takes,
 * its custom models, how it is exported, the text it is written as and, for a prefab, what its copies follow it by. What the window has of the one that was on goes with the tab of that one.
 * A project that says no screen is laid out at the one the settings start a project with, one that says no camera
 * is shown whole, and one that says nothing of what is behind its TextDraws is shown over black.
 * Other windows are kept from editing it. Whoever shows a project that another window may have claims it first.
 * A project that is laid over a picture has the one the browser keeps for it shown behind its TextDraws once it is read.
 * One that is tied to a file says from the start whether the file has it as it is.
 *
 * @param id - The id of the project
 * @param project - The project
 * @param tie - What ties it to a file, or null when it has none
 * @param index - How many tabs are to stand before its own when it has none yet, all of them unless given
 * @param picture - What the browser keeps a picture of the user's own under that it is laid over, which is its id unless given
 */
export function showProject(id: string, project: IProject, tie: TNullable<IFileTie> = null, index?: number, picture: string = id): void {
  const { document, editor } = project;

  showOnTab(id, () => {
    const { report, settle } = useProjectStore.getState();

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
      editor.hoverNamed,
    );
    useExportStore.getState().open(editor.export);
    // The picture a project is laid over is not in the project: it is read from the browser, and shows when it arrives.
    usePictureStore.getState().show(null);
    useLayersStore.getState().rename(null);
    useLayersStore.getState().track(null, null);
    useIssuesStore.getState().report([]);
    handBack(new Map());
    useProjectStore.setState({ prefab: editor.prefab ?? null });
    settle(readProjectMark(), tie === null ? null : toProjectFile(tie));
  }, index);

  void holdProject(id);

  if (editor.background?.kind === EBackground.PICTURE) {
    void loadPicture(id, picture);
  }
}

/**
 * @description
 * Show a new project under a name: one made of what the settings start a project with, a picture of the user's own among it
 *
 * @param id - The id of the project
 * @param name - What the project is called
 * @param index - How many tabs are to stand before its own when it has none yet, all of them unless given
 */
export function showNewProject(id: string, name: string, index?: number): void {
  showProject(id, createNewProject(name), null, index, NEW_PICTURE_ID);
}

/**
 * @description
 * Tell what a new project is called: what every new one is, with a number after it when a project that is open is called that already,
 * so that the tabs of the two are told apart. One that has a tab, as after a reload, is called what that says.
 *
 * @param id - The id of the project
 * @param isInstead - Whether it comes in place of the project that is on, which goes and leaves it its name
 * @returns The name
 */
function findNewName(id: string, isInstead: boolean): string {
  const { id: on } = useProjectStore.getState();
  const { tabs } = useTabsStore.getState();
  const own = tabs.find(tab => tab.id === id);

  if (own !== undefined) {
    return own.name;
  }

  // One that gives way to the new one leaves it its name.
  const taken = new Set([...tabs.filter(tab => tab.id !== on).map(tab => tab.name), ...isInstead || isGivingWay() ? [] : [readName()]]);
  let name = DEFAULT_DOCUMENT_NAME;

  for (let count = 2; taken.has(name); count++) {
    name = `${DEFAULT_DOCUMENT_NAME} ${count}`;
  }

  return name;
}

/**
 * @description
 * Show a new project: an empty document, laid out at the screen the settings start a project with, for the server and over the background they say.
 * The browser keeps nothing of it until it is changed.
 *
 * @param id - The id of the project, one of its own unless given
 * @param index - How many tabs are to stand before its own when it comes in place of the one that is on, which goes then. It stands after all of them unless given.
 */
export function startProject(id: string = createId(), index?: number): void {
  showNewProject(id, findNewName(id, index !== undefined), index);
}

/**
 * @description
 * Show the start page, on a tab of a new project that nobody did anything with: it goes as that is begun with, in whichever way
 *
 * @param id - The id of the project, one of its own unless given
 * @param index - How many tabs are to stand before its own when it comes in place of the one that is on, which goes then. It stands after all of them unless given.
 */
export function showStart(id: string = createId(), index?: number): void {
  changeAtOnce(() => {
    startProject(id, index);
    useTabsStore.getState().change(id, { isStart: true });
  });

  keepTabs();
}

/**
 * @description
 * Have the new project that is on begin with what the settings say now: the server its code is for, and what lies behind its TextDraws where that was chosen.
 * Nothing else of it is touched, where it is looked at from included, and it is as new as it was. It is for one nobody touched.
 *
 * @param isOver - Whether what lies behind it was chosen, and not the server alone
 */
export function renewProject(isOver: boolean): void {
  const { id, settle } = useProjectStore.getState();
  const { editor } = createNewProject(readName());

  changeAtOnce(() => {
    if (isOver) {
      useViewStore.getState().setBackground(editor.background ?? DEFAULT_BACKGROUND);
    }

    useExportStore.getState().open(editor.export);
    settle(readProjectMark(), null);
  });

  if (isOver) {
    void loadPicture(id, NEW_PICTURE_ID);
  }
}

/**
 * @description
 * A project as it was read from the browser to be shown
 */
export interface IReadProject {

  /**
   * @description
   * The project
   */
  readonly project: IProject;

  /**
   * @description
   * What ties it to its file, or null when it has none
   */
  readonly tie: TNullable<IFileTie>;
}

/**
 * @description
 * Read a project the browser keeps, for it to be shown, and say so when it cannot be: one that cannot be read is left where it is,
 * and one that is gone is taken out of the list.
 *
 * @param id - The id of the project
 * @param name - What the project is called, to say which could not be opened
 * @param given - What ties the project to its file, which is what the browser keeps of that unless given
 * @returns A promise that settles with the project, with null when the browser no longer keeps it, or with the error that says why it cannot be read
 */
export async function readKept(id: string, name: string, given: TNullable<IFileTie> = null): Promise<TResult<StorageError, TNullable<IReadProject>>> {
  const [error, kept] = await readProject(id);
  const [, tie] = given === null ? await readTie(id) : [null, given];

  if (error !== null) {
    notify(t("project.nameCouldNotBeOpenedMessage", { name, message: error.message }), { tone: EToastTone.ERROR });

    return [error, null];
  }

  if (kept === null) {
    useProjectStore.getState().forget(id);
    notify(t("project.nameCouldNotBeOpenedThisBrowser", { name }), { tone: EToastTone.ERROR });

    return [null, null];
  }

  // The project may have been kept by another window since it was listed: what the lists show of it is what was just read.
  useProjectStore.getState().keep(kept.summary, null);

  return [null, { project: kept.project, tie }];
}

/**
 * @description
 * Show a project the browser keeps, and say so when it cannot be
 *
 * @param id - The id of the project
 * @param name - What the project is called, to say which could not be opened
 * @param tie - What ties the project to its file, which is what the browser keeps of that unless given
 * @param index - How many tabs are to stand before its own when it has none yet, all of them unless given
 * @returns A promise that settles with whether the project is shown
 */
export async function showKept(id: string, name: string, tie: TNullable<IFileTie> = null, index?: number): Promise<boolean> {
  const [, kept] = await readKept(id, name, tie);

  if (kept !== null) {
    showProject(id, kept.project, kept.tie, index);
  }

  return kept !== null;
}

/**
 * @description
 * Take what was put aside of a project that the database keeps a later version of, which another window kept:
 * the changes would be lost with it. When the database has them already nothing is, as when the window was gone
 * before it heard that they were kept. Otherwise they become a project of their own, or a prefab where they are of one, over a copy of the picture it is laid over, and that is said.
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

  const [id, kind] = project.editor.prefab === undefined ? [createId(), "project"] : [createPrefabId(), "prefab"];
  const name = `${project.document.name}${RECOVERED_SUFFIX}`;
  const [error, summary] = await writeProject(id, { ...project, document: renameDocument(project.document, name) }, record.updatedAt);

  if (error === null) {
    await copyPicture(record.id, id);
    tellWindows({ kind: EWindowMessage.KEPT, summary });
    notify(t(kind === "prefab" ? "project.theLastChangesToThePrefab" : "project.theLastChangesToTheProject", { name: record.name, copy: name }), { tone: EToastTone.ERROR });
  }

  return error === null;
}

/**
 * @description
 * Move the projects that were put aside as their windows were last left into the database, where the projects are kept.
 * They are what the windows had that the database did not have yet. One the database does not take is left aside,
 * to be moved the next time, and so is one another window has, which moves it by itself.
 * None is moved over a version the database keeps later than its window knew of. The other windows are told of each: nobody else does that
 * before this one has its session.
 *
 * @returns A promise that settles with the records that were put aside, by the ids of their projects
 */
async function takeAsides(): Promise<ReadonlyMap<string, IProjectRecord>> {
  const asides = new Map<string, IProjectRecord>();

  for (const key of listStorage(PENDING_STORAGE_KEY)) {
    const aside = readStorage(key, parseAsideProject);

    // One this build cannot read is of a newer one, which can.
    if (aside === null) {
      continue;
    }

    const { picture, record, since } = aside;
    const wasHeld = isHeld(record.id);

    if (!await holdProject(record.id)) {
      continue;
    }

    asides.set(record.id, record);

    const [error, summary] = await writeProjectRecord(record, since);

    if (summary !== null) {
      tellWindows({ kind: EWindowMessage.KEPT, summary });
    }

    if (error === null && picture !== undefined) {
      await givePicture(record.id, picture);
    }

    if (error === null || (error.failure === EStorageFailure.ELSEWHERE && await recover(record))) {
      removeStorage(key);
    }

    if (!wasHeld) {
      releaseProject(record.id);
    }
  }

  return asides;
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
 * Open the session in a browser whose projects cannot be read: with what was put aside of each project that was open, and the one that was on
 * empty when nothing was. The others stay on their tabs, to be gone to once the browser answers. That nothing is kept is said.
 *
 * @param id - The id of the project that is on
 * @param asides - What was put aside, by the ids of the projects
 * @param failure - Why the projects cannot be read
 */
function openUnread(id: string, asides: ReadonlyMap<string, IProjectRecord>, failure: TStorageFailure): void {
  const others = useTabsStore.getState().tabs.map(tab => tab.id).filter(other => other !== id && asides.has(other));

  for (const shown of [...others, id]) {
    const [, project] = parseProject(asides.get(shown)?.project ?? "");

    if (project !== null) {
      showProject(shown, project);
    }
    else if (shown === id) {
      showNewProject(shown, DEFAULT_DOCUMENT_NAME);
    }

    if (project !== null || shown === id) {
      useProjectStore.getState().report(ESaveStatus.FAILED, failure);
    }
  }

  announceFailure(failure, asides.has(id));
}

/**
 * @description
 * Check if the window is to open with an empty project, which holds for this once
 *
 * @returns True if it is, false otherwise
 */
function takeEmpty(): boolean {
  const isEmpty = readStorage(EMPTY_STORAGE_KEY, value => value === true, EStorageArea.WINDOW);

  removeStorage(EMPTY_STORAGE_KEY, EStorageArea.WINDOW);

  return isEmpty;
}

/**
 * @description
 * Open the editor's session, before the editor shows: list the projects the browser keeps, give each that was open its tab again,
 * and show the one that was on. The others are read as they are gone to.
 * A window that is reloaded has its own projects back, and a new one opens with those that were open in the one that was used last.
 * What the windows were last left with and the database did not have yet is moved to the database first.
 * With one that was open and the browser never came to keep, a new project is shown under its id. With none known to have been open
 * the one that was edited last is shown, and the start page when there is none.
 * The one that was on is shown as it is kept when another window has it, and is not edited here until it is taken over. Any other that another window has
 * is open there and not here, unless this window had left it to that one before.
 * When the project that was on cannot be read, it is left where it is and said so, and a new one is shown beside the others.
 * So is one where the project that was on had stopped the editor and the user asked for that.
 * In a browser that keeps nothing the editor opens all the same, with what was put aside when there is any,
 * and says that nothing is kept.
 *
 * @returns A promise that settles once a project is shown
 */
export async function restoreSession(): Promise<void> {
  await joinWindows();

  const { list, leave } = useProjectStore.getState();
  const { arrange, shelve } = useTabsStore.getState();
  const isEmpty = takeEmpty();
  const id = isEmpty ? createId() : readStorage(PROJECT_STORAGE_KEY, readId, EStorageArea.WINDOW) ?? readStorage(PROJECT_STORAGE_KEY, readId);
  const { closed, tabs: records } = readTabs();
  // A window of an editor that had no tabs yet had one project open.
  const known: ReadonlyArray<ITabRecord> = isEmpty || id === null || records.some(record => record.id === id) ? records : [...records, { id, name: DEFAULT_DOCUMENT_NAME, isAway: false, isBehind: false, isNew: true, isPinned: false }];
  const held = new Map(await Promise.all(known.map(async record => [record.id, await holdProject(record.id, { wait: HOLD_WAIT })] as const)));
  const isOurs = isEmpty || id === null || held.get(id) === true;
  const asides = await takeAsides();
  const [error, projects] = await listProjects();
  const listed = new Map(projects?.map(project => [project.id, project]));
  const toTab = (record: ITabRecord): ITab => ({ ...record, name: listed.get(record.id)?.name ?? record.name, isAway: held.get(record.id) !== true, work: null });
  // A project another window has is open there. One that is gone, as after it was deleted in another window, is open nowhere.
  const isOpen = (record: ITabRecord): boolean => (record.isAway || held.get(record.id) === true) && (error !== null || record.isNew || listed.has(record.id));

  arrange(known.filter(record => record.id === id || isOpen(record)).map(toTab));
  known.filter(record => record.id !== id && !isOpen(record)).forEach(record => releaseProject(record.id));

  if (error !== null) {
    openUnread(isOurs ? id ?? createId() : createId(), asides, error.failure);

    return;
  }

  list(projects);
  shelve(closed.filter(tab => listed.has(tab.id)).map(tab => ({ ...tab, work: null, keptAt: 0 })));

  // A browser that broke down before it noted which project was open knows of none: the one that was edited last is the likeliest.
  const open = id === null ? await findFree(listPlain(projects)) : listed.get(id) ?? null;

  if (open === null) {
    // What is chosen in the setup of a first use shows on the canvas behind it, and the start page comes after that.
    const begin = isEmpty || isFirstUse() || records.some(record => record.id === id && record.isStart !== true) ? startProject : showStart;

    begin(isOurs ? id ?? createId() : createId());
  }
  else if (!await showKept(open.id, open.name)) {
    arrange(useTabsStore.getState().tabs.filter(tab => tab.id !== open.id));
    startProject();
  }
  else if (!isOurs) {
    leave(EAway.ELSEWHERE);
  }
}
