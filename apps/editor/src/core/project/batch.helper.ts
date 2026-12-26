import type { TNullable, TResult } from "@eoussama/core";

import type { IHandedFile, IOpenedFile } from "../types/file.type.ts";
import type { IFiledProject } from "../types/project.type.ts";

import { dropPicture, isPictureFile } from "../background/picture.helper.ts";
import { PROJECT_FILE } from "../consts/file.const.ts";
import { EAdding } from "../enums/adding.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { askForFiles, readHandedFile, takeDroppedFiles, takeFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { isScriptFile, openScriptFile } from "../import/source.helper.ts";
import { isSheetFile, nameByText, readSheetFile, showText } from "../sheet/open.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { joinNames } from "../utils/names.ts";
import { parseFile } from "./content.helper.ts";
import { addFile, showFile } from "./opening.helper.ts";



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
 * Read a file as a project, and say why when it cannot be. The file is not trusted.
 * A file of text makes a project that keeps the text, and is of no project of this browser.
 *
 * @param handed - The file
 * @returns A promise that settles with the file and its project, or with null when it was refused
 */
async function readProjectOf(handed: IHandedFile): Promise<TNullable<IProjectOfFile>> {
  const [unread, file] = await readHandedFile(handed);

  if (unread !== null) {
    notify(`${handed.file.name} could not be read. ${describeFileError(unread)}`, { tone: EToastTone.ERROR });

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
 * Add the projects of files to those of this browser, beside the one that was opened, and say what became of them:
 * which were added and where they are, which were there already, and which are there and are not the same as their file
 *
 * @param files - The files with their projects
 * @returns A promise that settles once they were added
 */
async function addProjects(files: ReadonlyArray<IProjectOfFile>): Promise<void> {
  const added: Array<string> = [];
  const present: Array<string> = [];
  const different: Array<string> = [];

  for (const { file, filed } of files) {
    const [error, adding] = await addFile(file, filed);
    const { name } = filed.project.document;

    if (error !== null) {
      notify(`${name} could not be added to your projects. ${error.message}`, { tone: EToastTone.ERROR });
    }
    else if (adding === EAdding.DIFFERENT) {
      different.push(file.name);
    }
    else {
      (adding === EAdding.ADDED ? added : present).push(name);
    }
  }

  const said = [
    ...(added.length === 0 ? [] : [`Added ${joinNames(added)} to your projects. ${added.length === 1 ? "It is" : "They are"} under Open recent in the document menu.`]),
    ...(present.length === 0 ? [] : [`${joinNames(present)} ${present.length === 1 ? "was" : "were"} among your projects already.`]),
  ];

  if (said.length > 0) {
    notify(said.join(" "));
  }

  if (different.length > 0) {
    notify(different.length === 1
      ? `${joinNames(different)} was left alone. This browser has its project already, and the two are not the same. Open the file by itself to choose which goes on.`
      : `${joinNames(different)} were left alone. This browser has their projects already, and they are not the same. Open each file by itself to choose which goes on.`, { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Open files the user handed over, each for what it is:
 *
 * - The first that holds a project is opened, and the projects of the others are added to those of this browser.
 *   When it is a file of text, its text is shown beside the canvas.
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
  const others = files.filter(file => !scripts.includes(file) && !pictures.includes(file));
  const projects = (await Promise.all(others.map(readProjectOf))).filter(project => project !== null);
  const [project, ...rest] = projects;
  const isShown = project === undefined ? others.length === 0 : await showFile(project.file, project.filed);

  if (project !== undefined && isShown && isSheetFile(project.file.name)) {
    showText();
  }

  await addProjects(rest);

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
 * They go the way of files that are picked: one that is not a project is refused, and the project being edited is settled and kept first.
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
