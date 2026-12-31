import type { TNullable, TResult } from "@eoussama/core";
import type { IRect, ISize } from "@satd/viewport";

import type { IBackdropPicture, IBackground } from "../types/background.type.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";
import type { IScene } from "../types/scene.type.ts";

import { tryCatch } from "@eoussama/core";
import { NO_SCENE, SCENE_FOLDER, SCENES } from "../consts/scene.const.ts";
import { EBackground } from "../enums/background.enum.ts";



/**
 * @description
 * Find a picture of San Andreas by the name a project keeps of it
 *
 * @param name - The name
 * @returns The picture, or null when this version of the editor has none of that name
 */
export function findScene(name: string): TNullable<IScene> {
  return SCENES.find(scene => scene.name === name) ?? null;
}

/**
 * @description
 * List what a new project can be laid over, in the order it is offered: black, and each picture of San Andreas
 *
 * @returns The options, each with the name of its picture as its value, or with what stands for none
 */
export function listSceneOptions(): ReadonlyArray<ISelectOption<string>> {
  return [{ value: NO_SCENE, label: "Black" }, ...SCENES.map(({ name, title }) => ({ value: name, label: title }))];
}

/**
 * @description
 * Tell which picture of San Andreas the screen shows
 *
 * @param background - What the screen shows behind the TextDraws
 * @returns The name of the picture, or null when the screen shows something else, a picture of the user's own included
 */
export function getShownScene(background: IBackground): TNullable<string> {
  return background.kind === EBackground.PICTURE ? background.scene ?? null : null;
}

/**
 * @description
 * Lay a screen over a picture, and keep the color it has for when it shows one
 *
 * @param background - What the screen shows behind the TextDraws
 * @param scene - The name of the picture of San Andreas, or null for the user's own
 * @returns What the screen shows with the picture
 */
export function withPicture(background: IBackground, scene: TNullable<string>): IBackground {
  const { color } = background;

  return { kind: EBackground.PICTURE, color, ...(scene === null ? {} : { scene }) };
}

/**
 * @description
 * Tell where the small picture of a picture of San Andreas is, which it is picked by
 *
 * @param scene - The picture
 * @returns The address, from the page
 */
export function getSceneThumbnail(scene: IScene): string {
  return `${SCENE_FOLDER}/small/${scene.name}.webp`;
}

/**
 * @description
 * Get a picture of San Andreas, which is fetched the first time it is picked and kept by the browser from then on
 *
 * @param scene - The picture
 * @returns A promise that settles with the picture, or with why it could not be had
 */
export async function readScene(scene: IScene): Promise<TResult<Error, IBackdropPicture>> {
  return tryCatch<Error, IBackdropPicture>(async () => {
    const response = await fetch(`${SCENE_FOLDER}/${scene.name}.webp`);

    if (!response.ok) {
      throw new Error(`The server answered ${response.status}.`);
    }

    const image = await createImageBitmap(await response.blob());

    return { name: scene.title, width: image.width, height: image.height, image, isCover: true };
  });
}

/**
 * @description
 * Find the part of a picture that covers a screen of another shape whole, with nothing stretched: the middle of it, with what is over cut off
 *
 * @param picture - How large the picture is
 * @param screen - How large the screen is
 * @returns The part of the picture, in its pixels
 */
export function getCover(picture: ISize, screen: ISize): IRect {
  const scale = Math.max(screen.width / picture.width, screen.height / picture.height);
  const [width, height] = [screen.width / scale, screen.height / scale];

  return { x: (picture.width - width) / 2, y: (picture.height - height) / 2, width, height };
}
