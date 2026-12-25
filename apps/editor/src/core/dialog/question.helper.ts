import type { TAnswer } from "../enums/answer.enum.ts";
import type { TConfirmation } from "../enums/confirmation.enum.ts";
import type { IQuestion } from "../types/question.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { EAnswer } from "../enums/answer.enum.ts";



/**
 * @description
 * Ask a question before doing something, if the settings have the editor ask before doing it.
 * When they do not, nothing is asked and the answer is to go ahead.
 *
 * @param confirmation - What is about to be done, as the settings name it
 * @param question - What to ask
 * @returns A promise that settles with the answer: the user's, or to go ahead when nothing was asked
 */
export async function askFirst(confirmation: TConfirmation, question: IQuestion): Promise<TAnswer> {
  if (!useSettingsStore.getState().settings.editor.confirmations[confirmation]) {
    return EAnswer.CONFIRM;
  }

  return useDialogStore.getState().ask(question);
}
