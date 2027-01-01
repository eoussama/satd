import type { TNullable } from "@eoussama/core";

import type { IPart } from "../types/part.type.ts";

import { t } from "@satd/language";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { notify } from "../toast/toast.helper.ts";
import { reopenEditor } from "./reopen.helper.ts";



/**
 * @description
 * Load a part of the editor for something the user asked for that shows nowhere yet, and say so when it cannot be loaded.
 * What says so offers to reload where that is what gets the part.
 *
 * @param part - The part
 * @param what - What the part is, as a sentence that says it could not be loaded starts with it, such as "The Pawn export"
 * @param retry - Tries again, for what the user has no way of their own to ask for again. It is offered unless only a reload helps.
 * @returns A promise that settles with the part, or with null when it could not be loaded, which is said
 */
export async function askForPart<T>(part: IPart<T>, what: string, retry?: () => void): Promise<TNullable<T>> {
  const [error, loaded] = await part.load();

  if (error !== null) {
    const again = retry === undefined ? undefined : { label: t("common.tryAgain"), run: retry };

    notify(t("common.whatCouldNotBeLoadedMessage", { what, message: error.message }), {
      tone: EToastTone.ERROR,
      action: error.needsReload ? { label: t("common.reload"), run: () => void reopenEditor() } : again,
    });
  }

  return loaded;
}
