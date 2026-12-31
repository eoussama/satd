import type { TNullable, TResult } from "@eoussama/core";

import type { IHandedFile, IOpenedFile } from "../types/file.type.ts";
import type { IFiledProject } from "../types/project.type.ts";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { dropPicture, isPictureFile } from "../background/picture.helper.ts";
import { PREFAB_FILE, PROJECT_FILE } from "../consts/file.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { askForFiles, readHandedFile, takeDroppedFiles, takeFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { isScriptFile, openScriptFile } from "../import/source.helper.ts";
import { importPrefabText } from "../prefab/import.helper.ts";
import { isSheetFile, nameByText, readSheetFile, showText } from "../sheet/open.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { joinNames } from "../utils/names.ts";
import { parseFile } from "./content.helper.ts";
import { openBehind, showFile } from "./opening.helper.ts";



/**
 * @description
 * A file that holds a project
 */
interface IProjectOfFile {

  /**
   * @description
   * The file, as it was read
   */
  readonly file: IOpenedFile;

  /**
   * @description
   * The project it holds
   */
  readonly filed: IFiledProject;
}

/**
 * @description
 * Read a file of text as the project it makes, which has no id: a text says of which project it is by nothing
 *
 * @param file - The file, as it was read
 * @returns A promise that settles with the project, or with an error that says why there is none
 */
async function readTextOf(file: IOpenedFile): Promise<TResult<Error, IFiledProject>> {
  const [error, project] = await readSheetFile(file);

  return error === null ? [null, { id: null, project }] : [error, null];
}

/**
 * @description
 * Read a file as text, and say why when it cannot be, as one that is gone since it was picked
 *
 * @param handed - The file
 * @returns A promise that settles with the file, or with null when it could not be read
 */
async function readOrSay(handed: IHandedFile): Promise<TNullable<IOpenedFile>> {
  const [unread, file] = await readHandedFile(handed);

  if (unread !== null) {
    notify(`${handed.file.name} could not be read. ${describeFileError(unread)}`, { tone: EToastTone.ERROR });
  }

  return file;
}

/**
 * @description
 * Read a file as a project, and say why when it cannot be. The file is not trusted.
 * A file of text makes a project that keeps the text, and is of no project of this browser.
 *
 * @param handed - The file
 * @returns A promise that settles with the file and its project, or with null when it was refused
 */
async function readProjectOf(handed: IHandedFile): Promise<TNullable<IProjectOfFile>> {
  const file = await readOrSay(handed);

  if (file === null) {
    return null;
  }

  const [problem, filed] = isSheetFile(file.name) ? await readTextOf(file) : parseFile(file.text);

  if (problem !== null) {
    notify(`${file.name} was not opened. ${problem.message}`, { tone: EToastTone.ERROR });

    return null;
  }

  return { file, filed };
}

/**
 * @description
 * Open the projects of several files, each on a tab of its own in the order of the files, and leave the first on.
 * One there is something to ask about, or to say, is shown for it.
 *
 * @param files - The files with their projects
 * @returns A promise that settles with whether the project of the first shows, which it does not when the user chose otherwise
 */
async function openProjects(files: ReadonlyArray<IProjectOfFile>): Promise<boolean> {
  const [first, ...rest] = files;
  const isShown = first !== undefined && await showFile(first.file, first.filed);
  const { id } = useProjectStore.getState();

  for (const { file, filed } of rest) {
    if (!await openBehind(file, filed)) {
      await showFile(file, filed);
    }
  }

  await goToTab(id);

  if (rest.length > 0) {
    useAnnounceStore.getState().say(`${files.length} projects opened, each on a tab of its own`);
  }

  return isShown;
}

/**
 * @description
 * Open files the user handed over, each for what it is:
 *
 * - Each that holds a project is opened on a tab of its own, and the first is the one that shows.
 *   When it is a file of text, its text is shown beside the canvas.
 * - Prefabs go among those of this browser, and no project is opened for them.
 * - A picture is laid behind the TextDraws of the project that shows then.
 * - The code of a script is shown in the dialog that imports, over that project.
 *
 * A .txt file holds either, and is taken for what is in it.
 *
 * One picture lies behind a project, and one script is imported at a time: what is left out for that is said.
 * So is a picture that came with projects of which none was opened, since it was not for the one that is open.
 *
 * @param handed - The files
 * @returns A promise that settles once each was taken or refused, or the user chose to stay
 */
export async function openFiles(handed: ReadonlyArray<IHandedFile>): Promise<void> {
  const files = await Promise.all(handed.map(async ({ file, handle }): Promise<IHandedFile> => ({ file: await nameByText(file), handle })));
  const scripts = files.filter(({ file }) => isScriptFile(file.name));
  const pictures = files.filter(({ file }) => !isScriptFile(file.name) && isPictureFile(file));
  const prefabs = files.filter(({ file }) => file.name.toLowerCase().endsWith(PREFAB_FILE.extension));
  const others = files.filter(file => !scripts.includes(file) && !pictures.includes(file) && !prefabs.includes(file));
  const projects = (await Promise.all(others.map(readProjectOf))).filter(project => project !== null);

  for (const handed of prefabs) {
    const file = await readOrSay(handed);

    if (file !== null) {
      await importPrefabText(file.text, file.name);
    }
  }

  const [project] = projects;
  const isShown = project === undefined ? others.length === 0 : await openProjects(projects);

  if (project !== undefined && isShown && isSheetFile(project.file.name)) {
    showText();
  }

  const [picture] = isShown ? pictures : [];
  const [script] = scripts;
  const left = [...pictures.filter(file => file !== picture), ...scripts.filter(file => file !== script)].map(({ file }) => file.name);

  if (picture !== undefined) {
    await dropPicture(picture.file);
  }

  if (script !== undefined) {
    await openScriptFile(script.file);
  }

  if (left.length > 0) {
    notify(`${joinNames(left)} ${left.length === 1 ? "was" : "were"} left out. A project takes one picture, and one script is imported at a time: open them one by one.`, { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Ask the user for project files, and open them. Files the browser cannot hand over are said so.
 *
 * @returns A promise that settles once they are opened or refused, or the user gave up
 */
export async function openProjectFile(): Promise<void> {
  const [error, files] = await askForFiles(PROJECT_FILE, true);

  if (error === null) {
    await openFiles(files);
  }
  else {
    notify(`The files could not be opened. ${describeFileError(error)}`, { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Open the files the installed editor was launched with, as when they are opened with it from the system.
 * They go the way of files that are picked: one that is not a project is refused.
 *
 * @param handles - What the browser gave of each file
 * @returns A promise that settles once they are opened or refused, or the user chose to stay
 */
export async function openLaunchedFiles(handles: ReadonlyArray<FileSystemHandle>): Promise<void> {
  const files: Array<IHandedFile> = [];

  for (const handle of handles) {
    const [error, file] = await takeFile(handle);

    if (error !== null) {
      notify(`${handle.name} could not be read. ${describeFileError(error)}`, { tone: EToastTone.ERROR });
    }
    else if (file !== null) {
      files.push(file);
    }
  }

  await openFiles(files);
}

/**
 * @description
 * Open the files that were dropped on the window, without those that are the game's, which are read elsewhere.
 * It has to be called while the drop is being told of, which is the only time the browser gives what was dropped.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @param isTaken - Tells whether a file is one that is read elsewhere, by its name
 * @returns A promise that settles once they are opened or refused, or the user chose to stay
 */
export async function openDroppedFiles(transfer: DataTransfer, isTaken: (name: string) => boolean): Promise<void> {
  const files = await takeDroppedFiles(transfer);

  await openFiles(files.filter(({ file }) => !isTaken(file.name)));
}
