import type { IQuestion } from "../core/types/question.type.ts";

import { describe, expect, it } from "vitest";

import { EAnswer } from "../core/enums/answer.enum.ts";
import { EDialog } from "../core/enums/dialog.enum.ts";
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

  describe("the dialogs that export and import", () => {
    it("should be closed to start with, open one at a time, and close", () => {
      expect(useDialogStore.getState().dialog).toBeNull();

      useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN);
      useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);

      expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);

      useDialogStore.getState().closeDialog();

      expect(useDialogStore.getState().dialog).toBeNull();
    });

    it("should take the place of the settings, and give way to them", () => {
      useDialogStore.getState().openSettings(ESettingsSection.GAME);
      useDialogStore.getState().openDialog(EDialog.EXPORT_PICTURE);

      expect(useDialogStore.getState()).toMatchObject({ settings: false, dialog: EDialog.EXPORT_PICTURE });

      useDialogStore.getState().openSettings();

      expect(useDialogStore.getState()).toMatchObject({ settings: true, dialog: null, section: ESettingsSection.GAME });
    });

    it("should take the place of the custom models, and give way to them", () => {
      useDialogStore.getState().openCustoms();
      useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);

      expect(useDialogStore.getState()).toMatchObject({ customs: false, dialog: EDialog.IMPORT_PAWN });

      useDialogStore.getState().openCustoms();

      expect(useDialogStore.getState()).toMatchObject({ customs: true, dialog: null });

      useDialogStore.getState().openSettings();

      expect(useDialogStore.getState()).toMatchObject({ customs: false, settings: true });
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

  describe("the command menu", () => {
    it("should be closed to start with, open, and close", () => {
      expect(useDialogStore.getState()).toMatchObject({ menu: false, behind: null });

      useDialogStore.getState().openMenu();

      expect(useDialogStore.getState().menu).toBe(true);

      useDialogStore.getState().closeMenu();

      expect(useDialogStore.getState().menu).toBe(false);
    });

    it("should take the place of the dialog that is open, and give it back as it was", () => {
      useDialogStore.getState().openSettings(ESettingsSection.GAME);
      useDialogStore.getState().openMenu();

      expect(useDialogStore.getState()).toMatchObject({ menu: true, settings: false });

      useDialogStore.getState().closeMenu();

      expect(useDialogStore.getState()).toMatchObject({ menu: false, settings: true, section: ESettingsSection.GAME, behind: null });

      useDialogStore.getState().openCustoms(-2000);
      useDialogStore.getState().openMenu();
      useDialogStore.getState().closeMenu();

      expect(useDialogStore.getState()).toMatchObject({ customs: true, giving: -2000 });
    });

    it("should not give it back when something was done from the menu, or when another dialog opened", () => {
      useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN);
      useDialogStore.getState().openMenu();
      useDialogStore.getState().closeMenu(false);

      expect(useDialogStore.getState()).toMatchObject({ menu: false, dialog: null, behind: null });

      useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN);
      useDialogStore.getState().openMenu();
      useDialogStore.getState().openSettings();

      expect(useDialogStore.getState()).toMatchObject({ menu: false, settings: true, dialog: null, behind: null });

      useDialogStore.getState().closeMenu();

      expect(useDialogStore.getState()).toMatchObject({ settings: true, dialog: null });
    });
  });
});
