import type { TTextKey } from "@satd/language";
import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";

import { t } from "@satd/language";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";



/**
 * @description
 * Read the words of a list of them in the language the editor speaks. The English ones answer beside them.
 *
 * @param key - What the list is found under
 * @returns The words
 */
function readWords(key: TTextKey): ReadonlyArray<string> {
  return t(key).split(/[,،、，]\s*/);
}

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
  [ETextDrawKind.TEXT]: ["text", "label", "string", ...readWords("layerSearch.text")],
  [ETextDrawKind.BOX]: ["box", "rectangle", ...readWords("layerSearch.box")],
  [ETextDrawKind.SPRITE]: ["sprite", "picture", "image", "texture", "icon", ...readWords("layerSearch.sprite")],
  [ETextDrawKind.PREVIEW]: ["model", "preview", "3d", ...readWords("layerSearch.model")],
};

/**
 * @description
 * The words a model preview is looked for by as well, by what its model is
 */
export const LAYER_MODEL_WORDS = {
  vehicle: ["car", "vehicle", ...readWords("layerSearch.vehicle")],
  object: ["object", ...readWords("layerSearch.object")],
  skin: ["skin", "player", "ped", ...readWords("layerSearch.skin")],
} satisfies Readonly<Record<string, ReadonlyArray<string>>>;

/**
 * @description
 * The words a TextDraw that players can click is looked for by
 */
export const LAYER_CLICK_WORDS: ReadonlyArray<string> = ["click", "clickable", "selectable", "button", ...readWords("layerSearch.click")];

/**
 * @description
 * The words a group is looked for by beside its name
 */
export const LAYER_GROUP_WORDS: ReadonlyArray<string> = ["group", "folder", ...readWords("layerSearch.group")];

/**
 * @description
 * The words a copy of a prefab is looked for by as well, beside its name and that of the prefab
 */
export const LAYER_PREFAB_WORDS: ReadonlyArray<string> = ["prefab", "copy", "component", ...readWords("layerSearch.prefab")];
