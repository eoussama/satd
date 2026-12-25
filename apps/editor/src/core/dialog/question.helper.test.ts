import type { IQuestion } from "../types/question.type.ts";

import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { askFirst } from "./question.helper.ts";



const QUESTION: IQuestion = { title: "Reset the settings?", message: "Every setting goes back to its default.", confirm: "Reset", destructive: true, alternative: null };

describe("asking before doing something", () => {
  it("should ask when the settings have the editor ask, and tell the answer", async () => {
    const answer = askFirst(EConfirmation.RESET_SETTINGS, QUESTION);

    expect(useDialogStore.getState().question).toBe(QUESTION);

    useDialogStore.getState().answer(EAnswer.CANCEL);

    await expect(answer).resolves.toBe(EAnswer.CANCEL);
  });

  it("should go ahead without asking when the settings have the editor not ask", async () => {
    useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.RESET_SETTINGS]: false } });

    await expect(askFirst(EConfirmation.RESET_SETTINGS, QUESTION)).resolves.toBe(EAnswer.CONFIRM);
    expect(useDialogStore.getState().question).toBeNull();
  });

  it("should look at the setting of what is about to be done, and at no other", async () => {
    useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.DELETE_PROJECT]: false } });

    await expect(askFirst(EConfirmation.DELETE_PROJECT, QUESTION)).resolves.toBe(EAnswer.CONFIRM);
    expect(useDialogStore.getState().question).toBeNull();
  });
});
