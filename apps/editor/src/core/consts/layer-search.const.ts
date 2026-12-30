import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";

import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";



/**
 * @description
 * The list of layers on the page
 */
export const LAYER_LIST = "[data-layer-list]";

/**
 * @description
 * How many letters of a word for a kind have to be typed for the kind to be found. One letter would find every text beside the names it is in.
 */
export const LAYER_WORD_LENGTH = 3;

/**
 * @description
 * The words people look for each kind of TextDraw by in the list of layers
 */
export const LAYER_KIND_WORDS: Readonly<Record<TTextDrawKind, ReadonlyArray<string>>> = {
  [ETextDrawKind.TEXT]: ["text", "label", "string"],
  [ETextDrawKind.BOX]: ["box", "rectangle"],
  [ETextDrawKind.SPRITE]: ["sprite", "picture", "image", "texture", "icon"],
  [ETextDrawKind.PREVIEW]: ["model", "preview", "3d"],
};

/**
 * @description
 * The words a model preview is looked for by as well, by what its model is
 */
export const LAYER_MODEL_WORDS = {
  vehicle: ["car", "vehicle"],
  object: ["object"],
  skin: ["skin", "player", "ped"],
} as const;

/**
 * @description
 * The words a TextDraw that players can click is looked for by
 */
export const LAYER_CLICK_WORDS: ReadonlyArray<string> = ["click", "clickable", "selectable", "button"];

/**
 * @description
 * The words a group is looked for by beside its name
 */
export const LAYER_GROUP_WORDS: ReadonlyArray<string> = ["group", "folder"];

/**
 * @description
 * The words a copy of a prefab is looked for by as well, beside its name and that of the prefab
 */
export const LAYER_PREFAB_WORDS: ReadonlyArray<string> = ["prefab", "copy", "component"];
