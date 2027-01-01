import type { IHandedFile } from "../types/file.type.ts";

import { t } from "@satd/language";
import { askForPart } from "../app/ask.helper.ts";
import { PROJECT_FILE } from "../consts/file.const.ts";
import { OPENING_PART } from "../consts/part.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { askForFiles, takeDroppedFiles, takeFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Open files the user handed over, each for what it is, with openFiles of batch.helper.ts, which is loaded for that
 *
 * @param files - The files
 * @returns A promise that settles once each was taken or refused, or the user chose to stay
 */
async function openHanded(files: ReadonlyArray<IHandedFile>): Promise<void> {
  if (files.length > 0) {
    const opener = await askForPart(OPENING_PART, t("project.whatOpensFiles"), () => void openHanded(files));

    await opener?.openFiles(files);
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
    await openHanded(files);
  }
  else {
    notify(t("project.theFilesCouldNotBeOpenedError", { error: describeFileError(error) }), { tone: EToastTone.ERROR });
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
      notify(t("project.nameCouldNotBeReadError", { name: handle.name, error: describeFileError(error) }), { tone: EToastTone.ERROR });
    }
    else if (file !== null) {
      files.push(file);
    }
  }

  await openHanded(files);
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

  await openHanded(files.filter(({ file }) => !isTaken(file.name)));
}
