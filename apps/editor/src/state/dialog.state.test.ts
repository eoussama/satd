import type { IQuestion } from "../core/types/question.type.ts";

import { describe, expect, it } from "vitest";

import { EAnswer } from "../core/enums/answer.enum.ts";
import { ESettingsSection } from "../core/enums/settings-section.enum.ts";
import { useDialogStore } from "./dialog.state.ts";



const QUESTION: IQuestion = { title: "Delete the project?", message: "It is gone for good.", confirm: "Delete", destructive: true, alternative: null };

describe("the dialog store", () => {
  describe("the settings dialog", () => {
    it("should start closed, on the shortcuts", () => {
      expect(useDialogStore.getState().settings).toBe(false);
      expect(useDialogStore.getState().section).toBe(ESettingsSection.SHORTCUTS);
    });

    it("should open on the section it is given", () => {
      useDialogStore.getState().openSettings(ESettingsSection.ABOUT);

      expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.ABOUT });
    });

    it("should open again on the section it showed last", () => {
      useDialogStore.getState().openSettings();
      useDialogStore.getState().showSection(ESettingsSection.CANVAS);
      useDialogStore.getState().closeSettings();

      expect(useDialogStore.getState().settings).toBe(false);

      useDialogStore.getState().openSettings();

      expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.CANVAS });
    });
  });

  describe("a question", () => {
    it("should ask nothing to start with", () => {
      expect(useDialogStore.getState().question).toBeNull();
    });

    it("should show what is asked until it is answered, and tell the answer to whoever asked", async () => {
      const answer = useDialogStore.getState().ask(QUESTION);

      expect(useDialogStore.getState().question).toBe(QUESTION);

      useDialogStore.getState().answer(EAnswer.CONFIRM);

      expect(useDialogStore.getState().question).toBeNull();
      await expect(answer).resolves.toBe(EAnswer.CONFIRM);
    });

    it("should answer a question that waits as canceled when another is asked in its place", async () => {
      const other = { ...QUESTION, title: "Reset the settings?" };
      const first = useDialogStore.getState().ask(QUESTION);
      const second = useDialogStore.getState().ask(other);

      await expect(first).resolves.toBe(EAnswer.CANCEL);
      expect(useDialogStore.getState().question).toBe(other);

      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);

      await expect(second).resolves.toBe(EAnswer.ALTERNATIVE);
    });

    it("should do nothing when an answer comes with no question asked", () => {
      useDialogStore.getState().answer(EAnswer.CONFIRM);

      expect(useDialogStore.getState().question).toBeNull();
    });

    it("should tell the answer once", async () => {
      const answer = useDialogStore.getState().ask(QUESTION);

      useDialogStore.getState().answer(EAnswer.CANCEL);
      useDialogStore.getState().answer(EAnswer.CONFIRM);

      await expect(answer).resolves.toBe(EAnswer.CANCEL);
    });
  });

  it("should open the custom models of the project, and close them", () => {
    expect(useDialogStore.getState().customs).toBe(false);

    useDialogStore.getState().openCustoms();
    expect(useDialogStore.getState().customs).toBe(true);

    useDialogStore.getState().closeCustoms();
    expect(useDialogStore.getState().customs).toBe(false);
  });
});
