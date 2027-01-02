import type { TNullable } from "@eoussama/core";
import type { CSSProperties } from "react";
import type { IBackground } from "../types/background.type.ts";

import { toCssColor } from "../color/color.helper.ts";
import { SCENE_FOLDER, SCENES } from "../consts/scene.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { getScreenColor } from "../view/background.helper.ts";
import { getSceneThumbnail } from "./scene.helper.ts";



/**
 * @description
 * Tell what lies behind a small picture of a screen, as a style of the page: the picture of San Andreas the screen is laid over, or its color.
 * What it does not show is over black, as a picture of the user's own, which is not read for it.
 *
 * @param background - What a project shows behind its TextDraws, or null when it says nothing of that
 * @param isLarge - Whether the picture is no small one, and wants the whole of what lies behind
 * @returns The style, nothing for black
 */
export function getBackdrop(background: TNullable<IBackground>, isLarge: boolean = false): CSSProperties {
  if (background === null) {
    return {};
  }

  const scene = background.kind === EBackground.PICTURE ? SCENES.find(({ name }) => name === background.scene) : undefined;

  return scene === undefined ? { backgroundColor: toCssColor(getScreenColor(background)) } : { backgroundImage: `url(${isLarge ? `${SCENE_FOLDER}/${scene.name}.webp` : getSceneThumbnail(scene)})` };
}
