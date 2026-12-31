import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { IGameRead, IListedFile } from "../types/game.type.ts";

import { toError, tryCatch } from "@eoussama/core";
import { toPathKey } from "@satd/game";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { FORGET_QUESTION, NOTHING_FOUND, NOTHING_USABLE } from "../consts/game-message.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { ESetupPage } from "../enums/setup-page.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { forgetModelNames } from "../model/name.helper.ts";
import { retryPreviews } from "../preview/previews.helper.ts";
import { readGameFolder, readGameIndex, writeGameFolder } from "../storage/game.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { tellWindows } from "../window/channel.helper.ts";
import { getGameClient } from "./client.helper.ts";
import { formatFiles } from "./format.helper.ts";
import { listDrop, listFolder, listInput, pickFolder, takeDroppedFolder } from "./listing.helper.ts";
import { resetTextures, retryTextures } from "./textures.helper.ts";
import { announceUnreadable, hasUnreadable, withdrawUnreadable } from "./unreadable.helper.ts";



/**
 * @description
 * The place of the archive most models are in, which only the folder of a whole game has
 */
const MAIN_ARCHIVE_PLACE = "models/gta3.img";

/**
 * @description
 * Check if the setup shows its step for the game's files, which says by itself what comes of them
 *
 * @returns True if it does, false otherwise
 */
function isSetUp(): boolean {
  const { dialog, setupPage } = useDialogStore.getState();

  return dialog === EDialog.SETUP && setupPage === ESetupPage.ASSETS;
}

/**
 * @description
 * Say that a reading gave nothing and why: in the game store, which the settings and the setup show, and in a toast as well
 * unless one of them is open on the game, where the reason is already in front of the user
 *
 * @param message - Why, in words to show a user
 */
function fail(message: string): void {
  const { settings, section } = useDialogStore.getState();

  useGameStore.getState().fail(message);

  if (!isSetUp() && (!settings || section !== ESettingsSection.GAME)) {
    notify(message, { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Say what reading the folder again found: how many files of it are not as they were kept, and how many were not there before
 *
 * @param read - What the reading gave
 * @returns What to say of it
 */
function describeChanges(read: IGameRead): string {
  const { changed: { length: changed }, added: { length: added } } = read;
  const verb = added === 1 ? "is" : "are";

  if (changed + added === 0) {
    return "Your game folder was read again. Nothing in it has changed since the last time.";
  }

  const said = changed === 0
    ? `${formatFiles(added)} ${verb} new since the last time.`
    : `${formatFiles(changed)} changed since the last time${added === 0 ? "" : `, and ${added} ${verb} new`}.`;

  return `Your game folder was read again. ${said} The editor draws with ${changed + added === 1 ? "it" : "them"} now.`;
}

/**
 * @description
 * Say what a reading gave, in a toast. The setup says itself that the files were read, and whether the browser keeps them, while it shows its step for them.
 *
 * @param read - What the reading gave
 * @param reading - What the files were read for
 */
function report(read: IGameRead, reading: TGameReading): void {
  const unkept = read.report?.unkept ?? null;

  if (reading === EGameReading.REPLACE && isSetUp()) {
    return;
  }

  if (unkept !== null) {
    notify(`Your game's files were read, but this browser could not keep them. ${unkept} They are in use until this window is closed, and have to be given again after that.`, { tone: EToastTone.ERROR });
  }
  else if (reading === EGameReading.REFRESH) {
    notify(describeChanges(read));
  }
  else {
    notify("Your game's files were read. The editor draws with them now.");
  }
}

/**
 * @description
 * Start from what the browser kept of the user's game on an earlier visit, before the editor shows:
 * what is known of the game is taken, with its widths in force, and whether a handle of its folder is kept.
 * Nothing is checked that cannot be: there is no folder to hold the files against, only what the browser kept.
 * A font file it kept and no longer has whole is said, as every text needs both.
 * A browser that kept nothing, or a worker that does not answer, leaves the editor knowing nothing of the game.
 * For one that kept nothing the worker is not even started: it is not to be waited for on a first visit.
 *
 * @returns A promise that settles once what the browser kept is known
 */
export async function restoreGame(): Promise<void> {
  const [, index] = await readGameIndex();

  if (index === null) {
    return;
  }

  const [error, kept] = await tryCatch(async () => getGameClient().restore());

  if (error !== null || kept === null) {
    return;
  }

  const [, folder] = await readGameFolder();

  useGameStore.getState().take(kept);
  useGameStore.getState().keepFolder(folder !== null);
  announceUnreadable(kept);

  // A browser the user told to let the editor into the folder on every visit needs no click. Nothing waits for it.
  if (folder !== null && kept.archives === EArchiveReach.AWAY) {
    void tryCatch(async () => folder.queryPermission?.({ mode: "read" })).then(async ([, state]) => state === "granted" ? attachFolder(folder) : false);
  }
}

/**
 * @description
 * Take what another window read of the user's game, or that it forgot the game, since the browser keeps one game for all of them.
 * What was made here of the files that were kept before is let go of. A window that is reading a folder itself goes on with that,
 * and one whose files the browser does not keep goes on with those.
 *
 * @returns A promise that settles once this window knows the game as the browser keeps it
 */
export async function followGame(): Promise<void> {
  const { game, reading } = useGameStore.getState();

  if (reading !== null || (game?.unkept ?? null) !== null) {
    return;
  }

  const [error, kept] = await tryCatch(async () => getGameClient().restore());

  if (error !== null) {
    return;
  }

  const [, folder] = await readGameFolder();

  resetTextures();
  forgetModelNames();
  withdrawUnreadable();
  useGameStore.getState().take(kept);
  useGameStore.getState().keepFolder(folder !== null);
}

/**
 * @description
 * Take the way to the archives of the game from its folder, and have what was missing for want of them read and rendered again.
 * What is kept of the game is not held against the folder: that is what reading it again does.
 *
 * @param folder - The handle of the folder
 * @returns A promise that settles with whether the folder has archives the editor can read
 */
async function attachFolder(folder: FileSystemDirectoryHandle): Promise<boolean> {
  const [error, game] = await tryCatch(async () => getGameClient().attach(await listFolder(folder)));

  if (error !== null || game === null) {
    return false;
  }

  retryPreviews();
  retryTextures();
  useGameStore.getState().take(game);

  return true;
}

/**
 * @description
 * Bring the user's game folder back within reach, for the archives of models that are not kept in the browser.
 * With the handle the browser keeps of the folder it takes one click, in which the browser asks the user to let the editor in:
 * that is only possible while the user is clicking something. A folder that was read before the editor looked for models
 * is read again on the way, and so is one of which the browser lost files it kept. Without a handle, when the editor is not let in, or when the folder is no longer there,
 * the settings ask for the folder.
 *
 * @returns A promise that settles once the folder is back, or is being asked for
 */
export async function bringFolderBack(): Promise<void> {
  const { game, begin } = useGameStore.getState();
  const [, folder] = await readGameFolder();
  const [, state] = folder === null ? [null, null] : await tryCatch(async () => folder.requestPermission?.({ mode: "read" }) ?? "granted");

  if (folder !== null && state === "granted") {
    if (game?.archives === EArchiveReach.UNREAD || hasUnreadable(game)) {
      if (await readListed(async () => listFolder(folder), EGameReading.REFRESH, "The folder could not be read again.")) {
        return;
      }
    }
    else {
      begin();

      if (await attachFolder(folder)) {
        return;
      }
    }
  }

  const { failure } = useGameStore.getState();

  useDialogStore.getState().openSettings(ESettingsSection.GAME);
  useGameStore.getState().ask(EGameReading.REFRESH);

  // Asking for the folder starts with nothing gone wrong, and why it is asked for is still to be said.
  if (folder !== null && state === "granted") {
    useGameStore.getState().fail(failure ?? "Your game folder is no longer where it was. Give it to the editor again.");
  }
}

/**
 * @description
 * Read a listing of files the user handed over, in the worker, and take what it gives: what is known of the game,
 * with its widths in force. The game store is told how far the reading is as it goes.
 * A listing that holds nothing the editor reads, or nothing the game could, changes nothing, and that is said.
 * Every texture that was decoded from the files that were known is let go of, to be read again from the new ones,
 * and so is what they called the models.
 *
 * @param files - The files of the listing
 * @param reading - Whether they take the place of what was kept, or are held against it
 * @returns A promise that settles with whether the listing gave something
 */
export async function readGame(files: ReadonlyArray<IListedFile>, reading: TGameReading): Promise<boolean> {
  const { begin, advance, take } = useGameStore.getState();

  begin();

  const [error, read] = await tryCatch(async () => getGameClient().read(files, reading, advance));

  if (error !== null) {
    fail(`The game's files could not be read. ${toError(error).message}`);

    return false;
  }

  if (read.report === null) {
    fail(read.refused === null ? NOTHING_FOUND : `${NOTHING_USABLE} ${read.refused}`);

    return false;
  }

  resetTextures();
  forgetModelNames();
  withdrawUnreadable();
  take(read.report);
  report(read, reading);

  if (read.report.unkept === null) {
    tellWindows({ kind: EWindowMessage.GAME });
  }

  return true;
}

/**
 * @description
 * List the files of a folder and read them. The game store is told that a folder is being read before the first
 * of its files is listed: a folder of thousands of files takes a while to go through, and would show nothing meanwhile.
 *
 * @param list - Lists the files, which it starts on before anything else is waited for
 * @param reading - Whether the files take the place of what was kept, or are held against it
 * @param unlisted - What is said when the files cannot be listed, before why
 * @returns A promise that settles with whether the folder gave something
 */
async function readListed(list: () => Promise<ReadonlyArray<IListedFile>>, reading: TGameReading, unlisted: string): Promise<boolean> {
  useGameStore.getState().begin();

  const [error, files] = await tryCatch(list);

  if (error !== null) {
    fail(`${unlisted} ${describeFileError(toError(error))}`);

    return false;
  }

  return readGame(files, reading);
}

/**
 * @description
 * Ask the user for the game's folder with the directory picker, and read it. The handle of the folder is kept
 * once it gave something, so that the folder is read again without being picked again.
 *
 * @param reading - Whether the folder takes the place of what was kept, or is held against it
 * @returns A promise that settles once the folder is read, or the user gave up
 */
export async function pickGameFolder(reading: TGameReading): Promise<void> {
  const [error, folder] = await pickFolder();

  if (error !== null) {
    fail(`The folder could not be opened. ${describeFileError(error)}`);

    return;
  }

  if (folder !== null && await readListed(async () => listFolder(folder), reading, "The folder could not be read.")) {
    const [unkept] = await writeGameFolder(folder);

    useGameStore.getState().keepFolder(unkept === null);
  }
}

/**
 * @description
 * Read the game's folder again through the handle the browser keeps of it, held against what was kept.
 * The browser asks the user to let the editor into the folder again, which it only does while the user is clicking something.
 * The user is asked for the folder when the browser keeps no handle of it, when the editor is not let in,
 * and when the folder gives nothing anymore, as one that was moved does. That last one is said.
 *
 * @returns A promise that settles once the folder is read, or is being asked for
 */
export async function readGameAgain(): Promise<void> {
  const [, folder] = await readGameFolder();
  const [refused, state] = folder === null ? [null, "denied"] : await tryCatch(async () => folder.requestPermission?.({ mode: "read" }) ?? "granted");

  if (folder === null || refused !== null || state !== "granted") {
    useGameStore.getState().ask(EGameReading.REFRESH);

    return;
  }

  if (!await readListed(async () => listFolder(folder), EGameReading.REFRESH, "The folder could not be read again.")) {
    const { failure, ask } = useGameStore.getState();

    // Asking for the folder starts with nothing gone wrong, and why it is asked for is still to be said.
    ask(EGameReading.REFRESH);
    useGameStore.getState().fail(failure ?? NOTHING_FOUND);
  }
}

/**
 * @description
 * Read the files a file input was given, a whole folder or files picked one by one.
 * Files that take the place of everything come from a folder the browser gave no handle of, so the handle
 * that was kept of the folder before is let go of.
 *
 * @param files - The files of the input
 * @param reading - Whether they take the place of what was kept, or are held against it
 * @returns A promise that settles once the files are read
 */
export async function takeGameInput(files: Iterable<File>, reading: TGameReading): Promise<void> {
  if (await readGame(listInput(files), reading) && reading === EGameReading.REPLACE) {
    await writeGameFolder(null);
    useGameStore.getState().keepFolder(false);
  }
}

/**
 * @description
 * Read the folder or the files that were dropped on the window. It has to be called while the drop is being told of,
 * which is the only time the browser gives what was dropped.
 * They are read for what the user is being asked a folder for. When the user is asked for none, they are held against
 * what is kept of the game, and are the first when nothing is.
 * Where the browser gives a handle of a dropped folder it is kept, as that of a folder that was picked is.
 * A folder that is held against what is kept has to be that of a whole game for that: it may be a few files of a mod.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @returns A promise that settles once what was dropped is read
 */
export async function takeGameDrop(transfer: DataTransfer): Promise<void> {
  const { asking, game } = useGameStore.getState();
  const reading = asking ?? (game === null ? EGameReading.REPLACE : EGameReading.REFRESH);
  // Both are asked for while the drop is being told of, and waited for later.
  const dropped = takeDroppedFolder(transfer);
  let isWhole = false;

  const isRead = await readListed(async () => {
    const files = await listDrop(transfer);

    isWhole = files.some(file => toPathKey(file.path).endsWith(MAIN_ARCHIVE_PLACE));

    return files;
  }, reading, "What was dropped could not be read.");

  if (!isRead || (reading === EGameReading.REFRESH && !isWhole)) {
    return;
  }

  const folder = await dropped;

  if (folder !== null || reading === EGameReading.REPLACE) {
    const [unkept] = await writeGameFolder(folder);

    useGameStore.getState().keepFolder(folder !== null && unkept === null);
  }
}

/**
 * @description
 * Forget the user's game, once the user said so: its files are taken out of the browser with the handle of its folder,
 * every texture that was decoded from them is let go of with what they call the models,
 * and text is laid out with the stand-in widths again.
 * The user's own game folder is not touched.
 *
 * @returns A promise that settles once the game is forgotten, or the user chose to keep it
 */
export async function forgetGame(): Promise<void> {
  if (await useDialogStore.getState().ask(FORGET_QUESTION) !== EAnswer.CONFIRM) {
    return;
  }

  const [error] = await tryCatch(async () => getGameClient().forget());

  if (error !== null) {
    notify(`The game's files could not be forgotten. ${toError(error).message}`, { tone: EToastTone.ERROR });

    return;
  }

  resetTextures();
  forgetModelNames();
  withdrawUnreadable();
  useGameStore.getState().take(null);
  useGameStore.getState().keepFolder(false);
  tellWindows({ kind: EWindowMessage.GAME });
  notify("This browser forgot the game's files. The editor draws in outline again.");
}
