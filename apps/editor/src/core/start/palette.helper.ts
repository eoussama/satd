import type { IPalette } from "@satd/model";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { givePaletteName, removePalette } from "../palette/section.helper.ts";
import { showStart } from "../project/session.helper.ts";
import { isAtStart } from "./shown.helper.ts";



/**
 * @description
 * Have the project under the start page be as new as it was. A palette of every project is changed with a step of the project that is on, for an undo:
 * nobody began that one yet, and it is to be kept nowhere for it.
 */
function renewStart(): void {
  if (isAtStart()) {
    showStart(useProjectStore.getState().id);
  }
}

/**
 * @description
 * Give a palette of every project another name, from the start page. An empty one is none, and it keeps the one it has.
 *
 * @param palette - The palette
 * @param text - What was typed
 */
export function renameSavedPalette(palette: IPalette, text: string): void {
  givePaletteName(palette, text);
  renewStart();
}

/**
 * @description
 * Delete a palette of every project, from the start page. It is asked first: there is no undo there that brings it back.
 *
 * @param palette - The palette
 * @returns A promise that settles once it is gone, or stays
 */
export async function removeSavedPalette(palette: IPalette): Promise<void> {
  if (await useDialogStore.getState().ask({
    title: t("project.manage.deleteName", { name: palette.name }),
    message: t("start.whereItIsUsedTheColorsStay"),
    confirm: t("common.delete"),
    destructive: true,
    alternative: null,
  }) === EAnswer.CONFIRM) {
    removePalette(palette);
    renewStart();
  }
}
