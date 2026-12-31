import type { TNullable, TResult } from "@eoussama/core";

import type { TBackground } from "../enums/background.enum.ts";
import type { IBackdropPicture, IBackground } from "../types/background.type.ts";
import type { IPictureRecord } from "../types/picture.type.ts";
import type { IScene } from "../types/scene.type.ts";

import { tryCatch } from "@eoussama/core";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { PICTURE_MAX_BYTES } from "../consts/background.const.ts";
import { SCREEN_MAX } from "../consts/screen.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { deletePicture, readPicture, writePicture } from "../storage/pictures.helper.ts";
import { changeWork, findAnyWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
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
 * How many times a picture was picked or chosen, which tells the last one that was from those before
 */
let turn = 0;

/**
 * @description
 * Get the picture a project is laid over: the one of San Andreas it names, or the one of the user's own the browser keeps for it
 *
 * @param id - The id of the project
 * @param scene - The name of the picture of San Andreas, or null for the user's own
 * @returns A promise that settles with the picture, or with null when there is none or it could not be had
 */
async function findPicture(id: string, scene: TNullable<string>): Promise<TNullable<IBackdropPicture>> {
  if (scene !== null) {
    const found = findScene(scene);
    const [, picture] = found === null ? [null, null] : await readScene(found);

    return picture;
  }

  const [, record] = await readPicture(id);
  const [, picture] = record === null ? [null, null] : await decodePicture(record);

  return picture;
}

/**
 * @description
 * Get the picture of a project and show it, as the project is opened: the one of San Andreas it names, or the user's own the browser keeps for it.
 * A project with no picture shows none, and one of San Andreas is not fetched for a project that only keeps its name while it shows something else.
 * A picture that arrives after another project was gone to is kept with the tab of the one it is of, and one that arrives after another was picked
 * is let go of: whoever goes back to a tab that has none for its project asks for it again.
 *
 * @param id - The id of the project that is being opened
 * @returns A promise that settles once the picture shows, or the project is known to have none
 */
export async function loadPicture(id: string): Promise<void> {
  const isShown = useProjectStore.getState().id === id;
  const background = isShown ? useViewStore.getState().background : findAnyWork(id)?.view.background;
  const scene = background?.scene ?? null;
  const before = turn;

  if (isShown) {
    usePictureStore.getState().show(null);
  }

  if (scene !== null && background?.kind !== EBackground.PICTURE) {
    return;
  }

  const picture = await findPicture(id, scene);

  // The project can be started again over another one while the first is on its way, as the setup does with each that is picked.
  if (turn !== before || (readBackground(id)?.scene ?? null) !== scene) {
    return;
  }

  if (useProjectStore.getState().id === id) {
    usePictureStore.getState().show(picture);
  }
  else {
    changeWork(id, work => ({ ...work, picture }));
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
  const mine = ++turn;
  const asked = readBackground(id);
  const found = await picture();
  const now = readBackground(id);

  // Another picture was picked meanwhile, or no picture at all, and nobody waits for this one anymore.
  if (mine !== turn || (now !== asked && now?.kind !== EBackground.PICTURE)) {
    return true;
  }

  if (found === null) {
    return false;
  }

  // One the browser is still asked for on behalf of the project comes too late from now on.
  turn++;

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
    notify(`The picture of ${scene.title} could not be loaded. Look at your connection and try again.`, { tone: EToastTone.ERROR, action: { label: "Try again", run: () => void showScene(scene) } });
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
    notify("This browser no longer has your picture for this project.", { tone: EToastTone.ERROR, action: { label: "Choose a picture", run: () => void choosePicture() } });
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
 * Lay the project over a picture the user handed over, such as a screenshot of their server, and show it behind the TextDraws.
 * The picture is kept in the browser beside the project, and stays there: it is no part of the project file.
 * A file that is no picture the browser reads is refused, and so is one that is too large. Either way that is said.
 * When the browser cannot keep the picture it shows all the same, until the project is left, and that is said too.
 * A picture that is still being read as another project is gone to lies behind the project it was chosen for, once that is gone back to.
 *
 * @param file - The picture
 * @returns A promise that settles with whether the picture shows
 */
async function layPicture(file: File): Promise<boolean> {
  const { id } = useProjectStore.getState();

  // One of San Andreas that is still on its way gives way to this one.
  turn++;

  if (file.size > PICTURE_MAX_BYTES) {
    notify(`${file.name} is too large. A picture can have ${PICTURE_MAX_BYTES / 1024 / 1024} MB at most.`, { tone: EToastTone.ERROR });

    return false;
  }

  const [unread, buffer] = await tryCatch<Error, ArrayBuffer>(async () => file.arrayBuffer());
  const record: TNullable<IPictureRecord> = unread === null ? { name: file.name, type: file.type, bytes: new Uint8Array(buffer) } : null;
  const [, picture] = record === null ? [null, null] : await decodePicture(record);

  if (record === null || picture === null) {
    notify(unread === null
      ? `${file.name} is no picture this browser can show. Try a PNG, a JPEG or a WebP.`
      : `${file.name} could not be read. ${describeFileError(unread)}`, { tone: EToastTone.ERROR });

    return false;
  }

  const [unkept] = await writePicture(id, record);

  if (useProjectStore.getState().id !== id) {
    changeWork(id, work => ({ ...work, picture, view: { ...work.view, background: withPicture(work.view.background, null) } }));

    return false;
  }

  usePictureStore.getState().show(picture);
  useViewStore.getState().setBackground(withPicture(useViewStore.getState().background, null));

  if (unkept !== null) {
    notify(`The picture is behind the TextDraws, but this browser could not keep it with the project, and it is gone once the project is left. ${unkept.message}`, { tone: EToastTone.ERROR });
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
  const [, before] = await readPicture(id);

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

  notify(`${file.name} lies behind the TextDraws now`, { action: { label: "Undo", run: () => void putBack() } });

  return true;
}

/**
 * @description
 * Keep the picture of a project that is not the one being edited yet, as it is copied or brought back,
 * and say so when the browser does not
 *
 * @param id - The id of the project
 * @param record - The picture
 * @returns A promise that settles once the picture is kept, or was said not to be
 */
export async function keepPicture(id: string, record: IPictureRecord): Promise<void> {
  const [unkept] = await writePicture(id, record);

  if (unkept !== null) {
    notify(`This browser could not keep the picture of the project. ${unkept.message}`, { tone: EToastTone.ERROR });
  }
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
  const [, record] = await readPicture(from);

  if (record !== null) {
    await keepPicture(to, record);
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
  const [, record] = await readPicture(id);

  if (record !== null) {
    await deletePicture(id);
  }

  return record;
}
