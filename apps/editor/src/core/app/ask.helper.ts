import type { TNullable } from "@eoussama/core";

import type { IPart } from "../types/part.type.ts";

import { EToastTone } from "../enums/toast-tone.enum.ts";
import { notify } from "../toast/toast.helper.ts";
import { reloadIntoUpdate } from "./worker.helper.ts";



/**
 * @description
 * Load a part of the editor for something the user asked for that shows nowhere yet, and say so when it cannot be loaded.
 * Once a new version of the editor took its place, what says so offers to reload.
 *
 * @param part - The part
 * @param what - What the part is, as a sentence that says it could not be loaded starts with it, such as "The Pawn export"
 * @returns A promise that settles with the part, or with null when it could not be loaded, which is said
 */
export async function askForPart<T>(part: IPart<T>, what: string): Promise<TNullable<T>> {
  const [error, loaded] = await part.load();

  if (error !== null) {
    notify(`${what} could not be loaded. ${error.message}`, {
      tone: EToastTone.ERROR,
      action: error.isReplaced ? { label: "Reload", run: () => void reloadIntoUpdate() } : undefined,
    });
  }

  return loaded;
}
