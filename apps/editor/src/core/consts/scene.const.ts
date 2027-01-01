import type { IScene } from "../types/scene.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * The pictures of San Andreas that can lie behind the TextDraws, in the order they are offered. They show Rockstar's game,
 * and are not under the license of the editor: see public/backgrounds/README.md, which says who made each and how they are taken out.
 * A project keeps the name of the one it is laid over, so a name stays what it is.
 */
export const SCENES: ReadonlyArray<IScene> = [
  { name: "las-venturas", title: "Las Venturas", words: t("scene.lasVenturas") },
  { name: "los-santos", title: "Los Santos", words: t("scene.losSantos") },
  { name: "san-fierro", title: "San Fierro", words: t("scene.sanFierro") },
  { name: "desert", title: t("scene.desert"), words: t("scene.desertWords") },
  { name: "base", title: t("scene.desertBase"), words: t("scene.baseWords") },
];

/**
 * @description
 * The folder the pictures are in, from the page
 */
export const SCENE_FOLDER = "./backgrounds";

/**
 * @description
 * The longest name of a picture that is read of a project, in characters
 */
export const SCENE_NAME_MAX = 64;
