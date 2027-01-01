import type { TResult } from "@eoussama/core";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { isObject } from "@eoussama/core";
import { dropCopies, listCopies } from "@satd/prefab";
import { copyText } from "../clipboard/text.helper.ts";
import { PREFAB_FILE } from "../consts/file.const.ts";
import { PREFAB_FILE_VERSION } from "../consts/prefab.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { saveFile, toFileName } from "../file/file.helper.ts";
import { parseJson } from "../file/json.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { parseFileValue, toFileValue } from "../project/content.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { toPrefab, toPrefabProject } from "./library.helper.ts";
import { readPrefabs } from "./known.helper.ts";



/*
 * Prefabs as a file and as a text to be shared: a .tdp file holds prefabs as JSON, each as the project it is kept as with its id and its version.
 * As the file of a project does, it says the target screen of each, what lies behind it, the color what a player points at takes on it, and what is hidden
 * and locked in it, so that the original looks elsewhere as it does here. One that says none of that is read all the same.
 * It does not say where the original was looked at from, how it is exported, or what text it is written as.
 *
 * It is not the text language, in which a document is written by hand and an id is whatever its name gives. The copies in the projects of others know a prefab
 * and what is in it by the ids and the version it has, so all of those have to arrive just as they left. What it holds copies of goes along for the same reason:
 * without those it could not follow them. The text that is copied is the very text of the file, so there is one thing to read.
 */

/**
 * @description
 * What is said of a text no prefab is read from
 */
const NO_PREFABS = "There are no SATD prefabs in it, or a part of them is missing.";

/**
 * @description
 * List a prefab and every other one that it holds, near or far, for it to be whole elsewhere
 *
 * @param id - The id of the prefab
 * @returns The prefabs, the one that was asked for first
 */
export function listWithHeld(id: string): ReadonlyArray<IKnownPrefab> {
  const prefabs = readPrefabs();
  const found = new Set<string>([id]);

  // What is added to a set while it is gone through is gone through as well.
  for (const known of found) {
    listCopies(prefabs.get(known)?.document ?? { groups: [] }).forEach(({ copy }) => prefabs.has(copy.prefab) && found.add(copy.prefab));
  }

  return [...found].flatMap(known => prefabs.get(known) ?? []);
}

/**
 * @description
 * Write prefabs as the text of a file
 *
 * @param prefabs - The prefabs
 * @returns The JSON text of the file, indented by two spaces
 */
export function serializePrefabs(prefabs: ReadonlyArray<IKnownPrefab>): string {
  return JSON.stringify({ version: PREFAB_FILE_VERSION, prefabs: prefabs.map(prefab => toFileValue(toPrefabProject(prefab), prefab.id)) }, null, 2);
}

/**
 * @description
 * Check if a text is one of prefabs, whether all in it can be read or not
 *
 * @param text - The text
 * @returns True if it is, false otherwise
 */
export function isPrefabText(text: string): boolean {
  const [, value] = parseJson(text);

  return isObject(value) && Array.isArray(value.prefabs);
}

/**
 * @description
 * Read the text of a file of prefabs. It is not trusted: each prefab is read as a project is, and one that says it holds itself does not.
 *
 * @param text - The text of the file
 * @returns The prefabs, or an error that says why there are none
 */
export function parsePrefabs(text: string): TResult<Error, ReadonlyArray<IKnownPrefab>> {
  const [, value] = parseJson(text);

  if (!isObject(value) || !Array.isArray(value.prefabs)) {
    return [new Error(NO_PREFABS), null];
  }

  if (typeof value.version === "number" && value.version > PREFAB_FILE_VERSION) {
    return [new Error("It was written by a newer version of SATD. Open it with that one."), null];
  }

  const prefabs = new Map<string, IKnownPrefab>();

  for (const entry of value.prefabs) {
    const [error, filed] = parseFileValue(entry, NO_PREFABS);

    if (error !== null) {
      return [error, null];
    }

    const prefab = filed.id === null ? null : toPrefab(filed.id, filed.project);

    if (prefab === null) {
      return [new Error("One of its prefabs says neither which it is nor in what version."), null];
    }

    const document = dropCopies(prefab.document, copy => copy.prefab === prefab.id);

    carryGuides(prefab.document, document);
    prefabs.set(prefab.id, { ...prefab, document });
  }

  return prefabs.size === 0 ? [new Error("There is no prefab in it."), null] : [null, [...prefabs.values()]];
}

/**
 * @description
 * Save a prefab as a file, with what it holds. The user is asked where to where the browser can ask.
 *
 * @param prefab - The prefab
 * @returns A promise that settles with whether it was saved, which it was not if the user gave up or the writing failed
 */
export async function savePrefab(prefab: IKnownPrefab): Promise<boolean> {
  const name = toFileName(prefab.document.name, PREFAB_FILE);
  const [error, saved] = await saveFile(PREFAB_FILE, name, serializePrefabs(listWithHeld(prefab.id)), null);

  if (error !== null) {
    notify(`${name} could not be saved. ${describeFileError(error)}`, { tone: EToastTone.ERROR });
  }
  else if (saved !== null) {
    notify(`Saved to ${saved.name}`);
  }

  return saved !== null;
}

/**
 * @description
 * Copy a prefab as text, with what it holds, to be sent to someone who pastes it in the editor
 *
 * @param prefab - The prefab
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyPrefab(prefab: IKnownPrefab): Promise<void> {
  return copyText(serializePrefabs(listWithHeld(prefab.id)), `Copied ${prefab.document.name} as text. Pasted in SATD, it is among the prefabs there.`);
}
