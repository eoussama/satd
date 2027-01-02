import type { TNullable, TResult } from "@eoussama/core";

import type { TBackground } from "../enums/background.enum.ts";
import type { IBackdropPicture, IBackground } from "../types/background.type.ts";
import type { IPictureRecord } from "../types/picture.type.ts";
import type { IScene } from "../types/scene.type.ts";

import { tryCatch } from "@eoussama/core";
import { t } from "@satd/language";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { NEW_PICTURE_ID, PICTURE_MAX_BYTES } from "../consts/background.const.ts";
import { SCREEN_MAX } from "../consts/screen.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { leaveStart } from "../start/leave.helper.ts";
import { deletePicture, hasPicture, readPicture, writePicture } from "../storage/pictures.helper.ts";
import { changeWork, findAnyWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { changeAtOnce } from "../utils/at-once.ts";
import { findScene, readScene, withPicture } from "./scene.helper.ts";



/**
 * @description
 * Bring a decoded picture down to the largest screen, along each axis that is longer. A file of a megabyte can hold
 * a picture that takes a gigabyte once it is decoded, and none of what is over the largest screen would ever show:
 * the picture is stretched over the screen whatever its shape.
 *
 * @param image - The picture as it was decoded
 * @returns A promise that settles with the picture, no larger than the largest screen
 */
async function shrinkPicture(image: ImageBitmap): Promise<ImageBitmap> {
  if (image.width <= SCREEN_MAX.width && image.height <= SCREEN_MAX.height) {
    return image;
  }

  const small = await createImageBitmap(image, {
    resizeWidth: Math.min(image.width, SCREEN_MAX.width),
    resizeHeight: Math.min(image.height, SCREEN_MAX.height),
    resizeQuality: "high",
  });

  image.close();

  return small;
}

/**
 * @description
 * Decode a picture the way a canvas draws one, no larger than the largest screen
 *
 * @param record - The file of the picture
 * @returns A promise that settles with the picture, or with the error that says the file is no picture the browser reads
 */
async function decodePicture(record: IPictureRecord): Promise<TResult<Error, IBackdropPicture>> {
  const [error, image] = await tryCatch<Error, ImageBitmap>(async () => shrinkPicture(await createImageBitmap(new Blob([record.bytes], { type: record.type }))));

  return error === null ? [null, { name: record.name, width: image.width, height: image.height, image }] : [error, null];
}

/**
 * @description
 * What was picked or chosen last for each project, by its id, which tells it from what was before
 */
const turns = new Map<string, object>();

/**
 * @description
 * Take note that a picture was picked or chosen for a project. One that was before it, and is still on its way, gives way to it, and those of other projects do not.
 *
 * @param id - The id of the project
 * @returns Tells whether nothing was picked or chosen for the project since
 */
function takeTurn(id: string): () => boolean {
  const mine = {};

  turns.set(id, mine);

  return () => turns.get(id) === mine;
}

/**
 * @description
 * The files of the pictures that new projects were laid over and the browser does not keep for them yet, by the picture as it shows.
 * The browser keeps nothing of a project nobody touched, and a project that is touched is to have the picture it began with,
 * whichever new ones begin with by then. So the file goes wherever the picture goes, which is with the tab of its project.
 */
const unkept = new WeakMap<IBackdropPicture, IPictureRecord>();

/**
 * @description
 * Those of them that were said not to be kept, which is said once however often it is tried again
 */
const told = new WeakSet<IBackdropPicture>();

/**
 * @description
 * What is being read for each project, by its id, with what the browser keeps it under: only what was asked for last is waited for
 */
const coming = new Map<string, { readonly from: string }>();

/**
 * @description
 * Find the file of the user's own picture that a project began with and the browser does not keep for it yet
 *
 * @param id - The id of the project
 * @returns The file, or null where there is none
 */
function findUnkept(id: string): TNullable<IPictureRecord> {
  const picture = findAnyWork(id)?.picture ?? null;

  return picture === null ? null : unkept.get(picture) ?? null;
}

/**
 * @description
 * Get the file of the user's own picture of a project, whether the browser keeps it for the project already or the project only began with it
 *
 * @param id - The id of the project
 * @returns A promise that settles with the picture, or with null when it has none
 */
async function readOwnPicture(id: string): Promise<TNullable<IPictureRecord>> {
  return findUnkept(id) ?? (await readPicture(id))[1];
}

/**
 * @description
 * Tell a picture of the user's own from others without all of it: by what its file is called, and how large it is
 *
 * @param record - The picture
 * @returns What tells it from others
 */
function toMark(record: IPictureRecord): string {
  return `${record.bytes.length} ${record.name}`;
}

/**
 * @description
 * Tell which picture a new project began with, where the browser does not keep it for the project yet
 *
 * @param id - The id of the project
 * @returns What tells the picture from others, for givePicture, or null where there is none
 */
export function readUnkeptMark(id: string): TNullable<string> {
  const record = findUnkept(id);

  return record === null ? null : toMark(record);
}

/**
 * @description
 * Tell whether a project has a picture of the user's own to be laid over, also while it shows something else
 *
 * @param id - The id of the project
 * @returns A promise that settles with whether it has
 */
export async function hasOwnPicture(id: string): Promise<boolean> {
  return findUnkept(id) !== null || hasPicture(id);
}

/**
 * @description
 * Have the browser keep the picture a new project began with as that of the project, as the project is kept for the first time. Any other has nothing to keep.
 * Where the browser does not take it that is said, and it is tried again each time the project is kept, for as long as the project is open.
 * One that is still on its way is copied from that of the new projects, which can be another by the time it is there.
 *
 * @param id - The id of the project
 * @returns A promise that settles once it is kept, or was said not to be
 */
export async function settlePicture(id: string): Promise<void> {
  const picture = findAnyWork(id)?.picture ?? null;
  const record = findUnkept(id);

  if (picture !== null && record !== null) {
    if (await keepPicture(id, record, !told.has(picture))) {
      unkept.delete(picture);
    }
    else {
      told.add(picture);
    }
  }
  else if (coming.get(id)?.from === NEW_PICTURE_ID) {
    await copyPicture(NEW_PICTURE_ID, id);
  }
}

/**
 * @description
 * Get the picture a project is laid over: the one of San Andreas it names, or the one of the user's own the browser keeps for it
 *
 * @param id - The id of the project, or what the browser keeps the picture for new projects under
 * @param scene - The name of the picture of San Andreas, or null for the user's own
 * @returns A promise that settles with the picture, or with null when there is none or it could not be had
 */
async function findPicture(id: string, scene: TNullable<string>): Promise<TNullable<IBackdropPicture>> {
  if (scene !== null) {
    const found = findScene(scene);
    const [, picture] = found === null ? [null, null] : await readScene(found);

    return picture;
  }

  const record = await readOwnPicture(id);
  const [, picture] = record === null ? [null, null] : await decodePicture(record);

  if (record !== null && picture !== null && id === NEW_PICTURE_ID) {
    unkept.set(picture, record);
  }

  return picture;
}

/**
 * @description
 * Lay a new project over black, since the browser has no picture for new projects to lay it over, as where the settings came from another browser.
 * It is as one that began so: nobody touched it for that.
 *
 * @param id - The id of the project
 */
function startOverBlack(id: string): void {
  const toBlack = <T extends { readonly background: IBackground }>(held: T): T => ({ ...held, background: { ...held.background, kind: EBackground.BLACK } });

  if (useProjectStore.getState().id === id) {
    const { kept } = useProjectStore.getState();

    changeAtOnce(() => {
      useViewStore.setState(toBlack(useViewStore.getState()));
      useProjectStore.setState({ kept: kept === null ? null : toBlack(kept) });
    });
  }
  else {
    changeWork(id, work => ({ ...work, view: toBlack(work.view), project: { ...work.project, kept: work.project.kept === null ? null : toBlack(work.project.kept) } }));
  }
}

/**
 * @description
 * Get the picture of a project and show it, as the project is opened: the one of San Andreas it names, or the user's own the browser keeps for it.
 * A project with no picture shows none, and one of San Andreas is not fetched for a project that only keeps its name while it shows something else.
 * A picture that arrives after another project was gone to is kept with the tab of the one it is of, and one that arrives after another was picked
 * is let go of: whoever goes back to a tab that has none for its project asks for it again.
 *
 * A new project has the user's own picture of what the browser keeps for all new ones. It has it for itself from the moment the browser keeps the project.
 *
 * @param id - The id of the project that is being opened
 * @param from - What the browser keeps a picture of the user's own under that is read, which is the id of the project unless given
 * @returns A promise that settles once the picture shows, or the project is known to have none
 */
export async function loadPicture(id: string, from: string = coming.get(id)?.from ?? id): Promise<void> {
  const background = readBackground(id);
  const scene = background?.scene ?? null;
  const mine = { from };

  coming.delete(id);

  // What new projects lie over can be gone through, and what is on shows until the next is there.
  if (useProjectStore.getState().id === id && (background?.kind !== EBackground.PICTURE || from !== NEW_PICTURE_ID)) {
    usePictureStore.getState().show(null);
  }

  if (background?.kind !== EBackground.PICTURE && (scene !== null || from === NEW_PICTURE_ID)) {
    return;
  }

  coming.set(id, mine);

  const picture = await findPicture(from, scene);

  // The project can be laid over another one while the first is on its way, as the setup does with each that is picked.
  if (coming.get(id) !== mine || (readBackground(id)?.scene ?? null) !== scene) {
    return;
  }

  coming.delete(id);

  if (picture === null && scene === null && from === NEW_PICTURE_ID) {
    startOverBlack(id);
  }
  else if (useProjectStore.getState().id === id) {
    usePictureStore.getState().show(picture);
  }
  else {
    changeWork(id, work => ({ ...work, picture }));
  }

  // The project was changed and kept meanwhile.
  if (useProjectStore.getState().projects.some(project => project.id === id)) {
    await settlePicture(id);
  }
}

/**
 * @description
 * Set what the game's screen shows behind the TextDraws of the project, and keep the color it has for when it shows one.
 * A project that is laid over a picture again shows the one the browser kept for it, which is read then.
 *
 * @param kind - What the screen shows from now on
 */
export function showBackground(kind: TBackground): void {
  useViewStore.getState().setBackground({ ...useViewStore.getState().background, kind });

  if (kind === EBackground.PICTURE && usePictureStore.getState().picture === null) {
    void loadPicture(useProjectStore.getState().id);
  }
}

/**
 * @description
 * Read what lies behind the TextDraws of a project, whether its tab is on or not
 *
 * @param id - The id of the project
 * @returns What lies there, or null for a project the window has nothing of
 */
function readBackground(id: string): TNullable<IBackground> {
  return useProjectStore.getState().id === id ? useViewStore.getState().background : findAnyWork(id)?.view.background ?? null;
}

/**
 * @description
 * Lay the project being edited over a picture, once it is there: until then what lay behind the TextDraws stays.
 * Whoever picks several one after the other sees the last, and so does who picks a color or black while a picture is on its way.
 *
 * @param scene - The name of the picture of San Andreas, or null for the user's own
 * @param picture - Gets the picture
 * @returns A promise that settles with false when there is no picture to show, and with true when it shows,
 * is with the tab of the project once another was gone to, or gave way to what was picked after it
 */
async function layOver(scene: TNullable<string>, picture: () => Promise<TNullable<IBackdropPicture>>): Promise<boolean> {
  const { id } = useProjectStore.getState();
  const isLast = takeTurn(id);
  const asked = readBackground(id);
  const found = await picture();
  const now = readBackground(id);

  // Another picture was picked meanwhile, or no picture at all, and nobody waits for this one anymore.
  if (!isLast() || (now !== asked && now?.kind !== EBackground.PICTURE)) {
    return true;
  }

  if (found === null) {
    return false;
  }

  // One the browser is still asked for on behalf of the project comes too late from now on.
  coming.delete(id);

  // The one a new project began with stays its own, to be laid over again.
  void settlePicture(id);

  if (useProjectStore.getState().id === id) {
    usePictureStore.getState().show(found);
    useViewStore.getState().setBackground(withPicture(useViewStore.getState().background, scene));
  }
  else {
    changeWork(id, work => ({ ...work, picture: found, view: { ...work.view, background: withPicture(work.view.background, scene) } }));
  }

  return true;
}

/**
 * @description
 * Lay the project over a picture of San Andreas, which is fetched the first time it is picked. One that cannot be had is said, with the way to try again.
 *
 * @param scene - The picture
 * @returns A promise that settles once the picture shows, or was said not to be had
 */
export async function showScene(scene: IScene): Promise<void> {
  if (!await layOver(scene.name, async () => findPicture("", scene.name))) {
    notify(t("background.thePictureOfTitleCouldNotBe", { title: scene.title }), { tone: EToastTone.ERROR, action: { label: t("common.tryAgain"), run: () => void showScene(scene) } });
  }
}

/**
 * @description
 * Lay the project over the picture of the user's own the browser keeps for it, as after one of San Andreas.
 * One it no longer has, or cannot read, is said, with the way to choose another.
 *
 * @returns A promise that settles once the picture shows, or was said not to be had
 */
export async function showOwnPicture(): Promise<void> {
  const { id } = useProjectStore.getState();

  if (!await layOver(null, async () => findPicture(id, null))) {
    notify(t("background.thisBrowserNoLongerHasYourPicture"), { tone: EToastTone.ERROR, action: { label: t("background.chooseAPicture"), run: () => void choosePicture() } });
  }
}

/**
 * @description
 * Check if a file is a picture, by what the browser takes it for, which goes by what its name ends with
 *
 * @param file - The file
 * @returns True if it is one, false otherwise
 */
export function isPictureFile(file: File): boolean {
  return file.type.startsWith("image/");
}

/**
 * @description
 * Read a picture the user handed over, to lay something over it. A file that is no picture the browser reads is refused, and so is one that is too large.
 * Either way that is said.
 *
 * @param file - The picture
 * @returns A promise that settles with the file as the browser keeps it, and the picture as it shows, or with null where it was refused
 */
export async function readPictureFile(file: File): Promise<TNullable<readonly [record: IPictureRecord, picture: IBackdropPicture]>> {
  if (file.size > PICTURE_MAX_BYTES) {
    notify(t("background.nameIsTooLargeAPictureCan", { name: file.name, size: PICTURE_MAX_BYTES / 1024 / 1024 }), { tone: EToastTone.ERROR });

    return null;
  }

  const [unread, buffer] = await tryCatch<Error, ArrayBuffer>(async () => file.arrayBuffer());
  const record: TNullable<IPictureRecord> = unread === null ? { name: file.name, type: file.type, bytes: new Uint8Array(buffer) } : null;
  const [, picture] = record === null ? [null, null] : await decodePicture(record);

  if (record === null || picture === null) {
    notify(unread === null
      ? t("background.nameIsNoPictureThisBrowserCan", { name: file.name })
      : t("common.nameCouldNotBeRead", { name: file.name, reason: describeFileError(unread) }), { tone: EToastTone.ERROR });

    return null;
  }

  return [record, picture];
}

/**
 * @description
 * Lay the project over a picture the user handed over, such as a screenshot of their server, and show it behind the TextDraws.
 * The picture is kept in the browser beside the project, and stays there: it is no part of the project file.
 * When the browser cannot keep the picture it shows all the same, until the project is left, and that is said too.
 * A picture that is still being read as another project is gone to lies behind the project it was chosen for, once that is gone back to.
 *
 * @param file - The picture
 * @returns A promise that settles with whether the picture shows
 */
async function layPicture(file: File): Promise<boolean> {
  const { id } = useProjectStore.getState();
  const isLast = takeTurn(id);
  const read = await readPictureFile(file);

  // A large one is read for longer than one that was chosen after it.
  if (read === null || !isLast()) {
    return false;
  }

  const [record, picture] = read;
  const [failure] = await writePicture(id, record);

  coming.delete(id);
  // The project under the start page is begun with that.
  leaveStart(id);

  if (useProjectStore.getState().id !== id) {
    changeWork(id, work => ({ ...work, picture, view: { ...work.view, background: withPicture(work.view.background, null) } }));

    return false;
  }

  usePictureStore.getState().show(picture);
  useViewStore.getState().setBackground(withPicture(useViewStore.getState().background, null));

  if (failure !== null) {
    notify(t("background.thePictureIsBehindTheTextdrawsBut", { message: failure.message }), { tone: EToastTone.ERROR });
  }

  return true;
}

/**
 * @description
 * Ask the user for a picture to lay the project over, and lay it over that
 *
 * @returns A promise that settles once the picture shows, was refused, or the user gave up
 */
export async function choosePicture(): Promise<void> {
  const file = await pickFile("image/*");

  if (file !== null) {
    await layPicture(file);
  }
}

/**
 * @description
 * Put something behind the TextDraws of a project that is open, whether its tab is on or not. A picture shows once it is there.
 *
 * @param id - The id of the project
 * @param background - What lies there from now on
 * @returns A promise that settles once it shows, or the project is known to have no such picture
 */
export async function putBackground(id: string, background: IBackground): Promise<void> {
  if (useProjectStore.getState().id === id) {
    useViewStore.getState().setBackground(background);
  }
  else {
    changeWork(id, work => ({ ...work, view: { ...work.view, background } }));
  }

  await loadPicture(id);
}

/**
 * @description
 * Lay the project over a picture that was dropped on the window, and say so. A drop may be a slip of the hand,
 * so the toast offers to put back what lay behind the TextDraws before, a picture that was kept included.
 *
 * @param file - The picture
 * @returns A promise that settles with whether the picture shows
 */
export async function dropPicture(file: File): Promise<boolean> {
  const { id } = useProjectStore.getState();
  const { background } = useViewStore.getState();
  const before = await readOwnPicture(id);

  if (!await layPicture(file)) {
    return false;
  }

  /**
   * @description
   * Put back what lay behind the TextDraws of the project, whether its tab is on by then or not
   *
   * @returns A promise that settles once it is back
   */
  const putBack = async (): Promise<void> => {
    await (before === null ? deletePicture(id) : writePicture(id, before));
    await putBackground(id, background);
  };

  notify(t("background.nameLiesBehindTheTextdrawsNow", { name: file.name }), { action: { label: t("common.undo"), run: () => void putBack() } });

  return true;
}

/**
 * @description
 * Keep the picture of a project that is not the one being edited yet, as it is copied or brought back,
 * and say so when the browser does not
 *
 * @param id - The id of the project
 * @param record - The picture
 * @param isSaid - Whether it is said, which it is unless given
 * @returns A promise that settles with whether the browser keeps the picture
 */
export async function keepPicture(id: string, record: IPictureRecord, isSaid: boolean = true): Promise<boolean> {
  const [failure] = await writePicture(id, record);

  if (failure !== null && isSaid) {
    notify(t("background.thisBrowserCouldNotKeepThePicture2", { message: failure.message }), { tone: EToastTone.ERROR });
  }

  return failure === null;
}

/**
 * @description
 * Copy the picture one project is laid over to another, as a project is duplicated. A project with no picture copies none.
 *
 * @param from - The id of the project that has the picture
 * @param to - The id of the project that is given a copy of it
 * @returns A promise that settles once the copy is kept, or there was nothing to copy
 */
export async function copyPicture(from: string, to: string): Promise<void> {
  const record = await readOwnPicture(from);

  if (record !== null) {
    await keepPicture(to, record);
  }
}

/**
 * @description
 * Give a project the picture it began with, where its window was left before the browser had it: the one new projects still begin with.
 * Where they begin with another by now the project has none. It is not laid over a picture it was never laid over.
 *
 * @param id - The id of the project
 * @param mark - What tells the picture from others, as readUnkeptMark told it
 * @returns A promise that settles once the picture is kept, or there was none to give
 */
export async function givePicture(id: string, mark: string): Promise<void> {
  const [, record] = await readPicture(NEW_PICTURE_ID);

  if (record !== null && toMark(record) === mark && !await hasPicture(id)) {
    await keepPicture(id, record);
  }
}

/**
 * @description
 * Take the picture of a project out of the browser, as the project is deleted, and hand it back for the deletion to be undone with
 *
 * @param id - The id of the project
 * @returns A promise that settles with the picture that was taken out, or with null when the project had none
 */
export async function takePicture(id: string): Promise<TNullable<IPictureRecord>> {
  const record = await readOwnPicture(id);

  if (record !== null) {
    await deletePicture(id);
  }

  return record;
}
