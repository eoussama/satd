import type { IBackground } from "../types/background.type.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { t } from "@satd/language";
import { BACKGROUND_OPTIONS } from "../consts/background.const.ts";
import { SCENES } from "../consts/scene.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { withPicture } from "./scene.helper.ts";



/**
 * @description
 * What stands before the name of a picture of San Andreas among the values
 */
const SCENE_PREFIX = "scene:";

/**
 * @description
 * List what a new project can be laid over, in the order a list offers it: what fills the screen, each picture of San Andreas, and one of the user's own.
 * A project says that it is laid over a picture first and which one after that. Here it is one choice.
 *
 * @returns The options, whose values tell them apart and mean nothing else
 */
export function listBackgroundOptions(): ReadonlyArray<ISelectOption<string>> {
  return [
    ...BACKGROUND_OPTIONS.filter(({ value }) => value !== EBackground.PICTURE),
    ...SCENES.map(({ name, title }) => ({ value: `${SCENE_PREFIX}${name}`, label: title })),
    { value: EBackground.PICTURE, label: t("background.yourOwnPicture") },
  ];
}

/**
 * @description
 * Tell which of the options a background is
 *
 * @param background - What lies behind the TextDraws
 * @returns The value of the option
 */
export function readBackgroundOption(background: IBackground): string {
  const { kind, scene } = background;

  return kind === EBackground.PICTURE && scene !== undefined ? `${SCENE_PREFIX}${scene}` : kind;
}

/**
 * @description
 * Take one of the options, and keep the color there is for when one is picked
 *
 * @param background - What lies behind the TextDraws before that
 * @param option - The value of the option
 * @returns What lies there with it
 */
export function withBackgroundOption(background: IBackground, option: string): IBackground {
  if (option.startsWith(SCENE_PREFIX)) {
    return withPicture(background, option.slice(SCENE_PREFIX.length));
  }

  const kind = BACKGROUND_OPTIONS.find(({ value }) => value === option)?.value ?? EBackground.BLACK;

  return { kind, color: background.color };
}
