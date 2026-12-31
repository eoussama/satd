import type { IQuestion } from "../core/types/question.type.ts";

import { describe, expect, it } from "vitest";

import { EAnswer } from "../core/enums/answer.enum.ts";
import { EDialog } from "../core/enums/dialog.enum.ts";
import { ESettingsSection } from "../core/enums/settings-section.enum.ts";
import { ESetupPage } from "../core/enums/setup-page.enum.ts";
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

  describe("the setup", () => {
    it("should begin with its first page each time it is opened", () => {
      useDialogStore.getState().openDialog(EDialog.SETUP);

      expect(useDialogStore.getState().setupPage).toBe(ESetupPage.CHOICES);

      useDialogStore.getState().turnSetup(ESetupPage.GAME);

      expect(useDialogStore.getState()).toMatchObject({ dialog: EDialog.SETUP, setupPage: ESetupPage.GAME });

      useDialogStore.getState().closeDialog();
      useDialogStore.getState().openDialog(EDialog.SETUP);

      expect(useDialogStore.getState().setupPage).toBe(ESetupPage.CHOICES);
    });
  });

  describe("the tour", () => {
    it("should be at no step to start with, go to one and end, with nothing of it closed by a dialog", () => {
      expect(useDialogStore.getState().tour).toBeNull();

      useDialogStore.getState().goTour(2);
      useDialogStore.getState().openPreview();

      expect(useDialogStore.getState()).toMatchObject({ preview: true, tour: 2 });

      useDialogStore.getState().closePreview();
      useDialogStore.getState().goTour(null);

      expect(useDialogStore.getState().tour).toBeNull();
    });
  });

  describe("the preview", () => {
    it("should start closed, open in place of a dialog, and close", () => {
      expect(useDialogStore.getState().preview).toBe(false);

      useDialogStore.getState().openSettings();
      useDialogStore.getState().openPreview();

      expect(useDialogStore.getState()).toMatchObject({ preview: true, settings: false });

      useDialogStore.getState().closePreview();

      expect(useDialogStore.getState().preview).toBe(false);
    });

    it("should go on under a dialog that is opened from it, and close with the command menu when something was done from there", () => {
      useDialogStore.getState().openPreview();
      useDialogStore.getState().openSettings(ESettingsSection.GAME);
      useDialogStore.getState().closeSettings();
      useDialogStore.getState().openMenu();
      useDialogStore.getState().closeMenu();

      expect(useDialogStore.getState()).toMatchObject({ preview: true, menu: false });

      useDialogStore.getState().openMenu();
      useDialogStore.getState().closeMenu(false);

      expect(useDialogStore.getState().preview).toBe(false);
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
      expect(useDialogStore.getState().menu).toBe(false);

      useDialogStore.getState().openMenu();

      expect(useDialogStore.getState().menu).toBe(true);

      useDialogStore.getState().closeMenu();

      expect(useDialogStore.getState().menu).toBe(false);
    });

    it("should open over the dialog that is open, which goes on as it was", () => {
      useDialogStore.getState().openSettings(ESettingsSection.GAME);
      useDialogStore.getState().openMenu();

      expect(useDialogStore.getState()).toMatchObject({ menu: true, settings: true });

      useDialogStore.getState().closeMenu();

      expect(useDialogStore.getState()).toMatchObject({ menu: false, settings: true, section: ESettingsSection.GAME });
    });

    it("should have that dialog close with it when something was done from it, or when another one opens", () => {
      useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN);
      useDialogStore.getState().openMenu();
      useDialogStore.getState().closeMenu(false);

      expect(useDialogStore.getState()).toMatchObject({ menu: false, dialog: null });

      useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN);
      useDialogStore.getState().openMenu();
      useDialogStore.getState().openSettings();

      expect(useDialogStore.getState()).toMatchObject({ menu: false, settings: true, dialog: null });
    });

    it("should close no dialog when it is closed already", () => {
      useDialogStore.getState().openSettings();
      useDialogStore.getState().closeMenu(false);

      expect(useDialogStore.getState().settings).toBe(true);
    });
  });
});
