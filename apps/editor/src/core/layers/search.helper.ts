import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";

import type { ILayerFound } from "../types/layer.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { foldText } from "../command-menu/match.helper.ts";
import { LAYER_CLICK_WORDS, LAYER_GROUP_WORDS, LAYER_KIND_WORDS, LAYER_LIST, LAYER_MODEL_WORDS, LAYER_PREFAB_WORDS, LAYER_WORD_LENGTH } from "../consts/layer-search.const.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { getGroupTitle } from "../group/name.helper.ts";
import { findPrefab } from "../prefab/follow.helper.ts";
import { isCustomSkinNumber, isObjectNumber, isVehicleNumber } from "../model/number.helper.ts";
import { toModelNumber } from "../preview/command.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { getLayerPreview } from "./preview.helper.ts";



/**
 * @description
 * Every word a TextDraw can be looked for by that is in neither its name nor its text
 */
const KNOWN_WORDS: ReadonlySet<string> = new Set([...Object.values(LAYER_KIND_WORDS), ...Object.values(LAYER_MODEL_WORDS), LAYER_CLICK_WORDS, LAYER_GROUP_WORDS].flat());

/**
 * @description
 * List the words a model preview is looked for by for what its model is
 *
 * @param model - The model number, as the game reads it
 * @returns The words
 */
function listModelWords(model: number): ReadonlyArray<string> {
  if (isVehicleNumber(model)) {
    return LAYER_MODEL_WORDS.vehicle;
  }

  return isObjectNumber(model) && !isCustomSkinNumber(model) ? LAYER_MODEL_WORDS.object : LAYER_MODEL_WORDS.skin;
}

/**
 * @description
 * List the words a TextDraw is looked for by that are in neither its name nor its text: those for its kind,
 * for what its model is, and for that players can click it
 *
 * @param textdraw - The TextDraw
 * @returns The words
 */
function listWords(textdraw: ITextDraw): ReadonlyArray<string> {
  const kind = getTextDrawKind(textdraw);

  return [
    ...LAYER_KIND_WORDS[kind],
    ...kind === ETextDrawKind.PREVIEW ? listModelWords(toModelNumber(textdraw.preview.model)) : [],
    ...textdraw.selectable ? LAYER_CLICK_WORDS : [],
  ];
}

/**
 * @description
 * Check if a word that is typed stands for one a TextDraw goes by: the very word, of one or of several, or the start of it once that is long enough.
 * A word that is one of them itself stands for nothing else: "text" is not the start of "texture".
 *
 * @param typed - The word that is typed, in small letters
 * @param known - The word the TextDraw goes by
 * @returns True if it does, false otherwise
 */
function isWordFor(typed: string, known: string): boolean {
  const isStart = typed.length >= LAYER_WORD_LENGTH && !KNOWN_WORDS.has(typed) && known.startsWith(typed);

  return isStart || [known, `${known}s`, `${known}es`].includes(typed);
}

/**
 * @description
 * Find what the list of layers shows while something is searched for: the TextDraws that have every word of it in their name
 * or in what their row says after it, whatever the size and the accents of the letters, or that go by it, as a sprite goes by "picture"
 * and one that players can click by "click". A group is found by its name, and as a group, and a copy of a prefab by the name of that too, and as a prefab.
 * What is in it is found by itself.
 *
 * @param document - The document
 * @param search - What is searched for
 * @returns What is found, or null when nothing is searched for, which is not the same as nothing being found
 */
export function findLayers(document: Pick<IDocument, "groups" | "textdraws">, search: string): TNullable<ILayerFound> {
  const words = foldText(search).letters.split(/\s+/).filter(word => word !== "");

  if (words.length === 0) {
    return null;
  }

  const isFound = (text: string, known: () => ReadonlyArray<string>): boolean => {
    const { letters } = foldText(text);

    return words.every(word => letters.includes(word) || known().some(name => isWordFor(word, name)));
  };

  return {
    textdraws: new Set(document.textdraws.filter(textdraw => isFound(`${textdraw.name} ${getLayerPreview(textdraw)}`, () => listWords(textdraw))).map(textdraw => textdraw.id)),
    groups: new Set(document.groups.filter((group) => {
      const prefab = findPrefab(group.copy);

      return prefab === null
        ? isFound(getGroupTitle(group), () => LAYER_GROUP_WORDS)
        : isFound(`${getGroupTitle(group)} ${prefab.document.name}`, () => [...LAYER_GROUP_WORDS, ...LAYER_PREFAB_WORDS]);
    }).map(group => group.id)),
  };
}

/**
 * @description
 * Read what is searched for in the list of layers of the project that is being edited
 *
 * @returns What is searched for, which is empty when nothing is
 */
export function readLayerSearch(): string {
  return useLayersStore.getState().searches.get(useProjectStore.getState().id) ?? "";
}

/**
 * @description
 * Check if there is anything to find, in the list or for what is searched for in it already
 *
 * @returns True if there is, false otherwise
 */
export function hasLayers(): boolean {
  return useDocumentStore.getState().history.present.state.textdraws.length > 0 || readLayerSearch() !== "";
}

/**
 * @description
 * Read which TextDraws the list of layers shows while it has the keys and something is searched for in it.
 * What is done to all of the list from there, as selecting all of it, is done to those.
 *
 * @returns What is found, or null when the list shows all of the document or something else has the keys
 */
export function readFoundInList(): TNullable<ILayerFound> {
  const { activeElement } = document;

  return activeElement instanceof Element && activeElement.matches(LAYER_LIST)
    ? findLayers(useDocumentStore.getState().history.present.state, readLayerSearch())
    : null;
}
