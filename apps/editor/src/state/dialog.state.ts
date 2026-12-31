import type { TNullable } from "@eoussama/core";

import type { TAnswer } from "../core/enums/answer.enum.ts";
import type { TDialog } from "../core/enums/dialog.enum.ts";
import type { TSettingsSection } from "../core/enums/settings-section.enum.ts";
import type { TSetupPage } from "../core/enums/setup-page.enum.ts";
import type { TQuestion } from "../core/types/question.type.ts";
import type { IDialogState } from "../core/types/state/dialog-state.type.ts";

import { create } from "zustand";
import { EAnswer } from "../core/enums/answer.enum.ts";
import { ESettingsSection } from "../core/enums/settings-section.enum.ts";
import { ESetupPage } from "../core/enums/setup-page.enum.ts";



/**
 * @description
 * State management store for what the editor shows over itself.
 * It starts with every dialog closed, the settings on their first section, and with nothing asked.
 */
export const useDialogStore = create<IDialogState>((set, get) => {
  // What tells whoever asked the question the answer. It is no state: nothing shows it, and it is called once.
  let resolve: TNullable<(answer: TAnswer) => void> = null;

  return {

    /**
     * @description
     * Whether the preview is open
     */
    preview: false,

    /**
     * @description
     * Whether the settings dialog is open
     */
    settings: false,

    /**
     * @description
     * The section the settings dialog shows
     */
    section: ESettingsSection.SHORTCUTS,

    /**
     * @description
     * Whether the dialog of the custom models of the project is open
     */
    customs: false,

    /**
     * @description
     * The number of the custom model whose files that dialog asks for
     */
    giving: null,

    /**
     * @description
     * Which of the dialogs that export and import is open
     */
    dialog: null,

    /**
     * @description
     * The page the setup shows
     */
    setupPage: ESetupPage.CHOICES,

    /**
     * @description
     * The step of the tour that shows
     */
    tour: null,

    /**
     * @description
     * Whether the command menu is open
     */
    menu: false,

    /**
     * @description
     * The id of what opens the level the command menu was opened on last, or null for the first one
     */
    level: null,

    /**
     * @description
     * What the editor is asking now
     */
    question: null,

    /**
     * @description
     * Open the preview
     */
    openPreview(): void {
      set({ preview: true, settings: false, customs: false, dialog: null, menu: false });
    },

    /**
     * @description
     * Close the preview
     */
    closePreview(): void {
      set({ preview: false });
    },

    /**
     * @description
     * Open the settings dialog
     *
     * @param section - The section to open it on, the one it showed last unless given
     */
    openSettings(section: TSettingsSection = get().section): void {
      set({ settings: true, section, customs: false, dialog: null, menu: false });
    },

    /**
     * @description
     * Close the settings dialog
     */
    closeSettings(): void {
      set({ settings: false });
    },

    /**
     * @description
     * Show a section of the settings dialog
     *
     * @param section - The section to show
     */
    showSection(section: TSettingsSection): void {
      set({ section });
    },

    /**
     * @description
     * Open the dialog of the custom models of the project
     *
     * @param giving - The number of the model whose files it asks for, or null for another model
     */
    openCustoms(giving: TNullable<number> = null): void {
      set({ customs: true, giving, settings: false, dialog: null, menu: false });
    },

    /**
     * @description
     * Close the dialog of the custom models of the project
     */
    closeCustoms(): void {
      set({ customs: false });
    },

    /**
     * @description
     * Open one of the dialogs that export and import
     *
     * @param dialog - Which dialog
     */
    openDialog(dialog: TDialog): void {
      set({ dialog, setupPage: ESetupPage.CHOICES, settings: false, customs: false, menu: false });
    },

    /**
     * @description
     * Close the dialog that exports or imports
     */
    closeDialog(): void {
      set({ dialog: null });
    },

    /**
     * @description
     * Turn to a page of the setup
     *
     * @param page - The page to show
     */
    turnSetup(page: TSetupPage): void {
      set({ setupPage: page });
    },

    /**
     * @description
     * Go to a step of the tour
     *
     * @param step - The step, counted from 0, or null to end it
     */
    goTour(step: TNullable<number>): void {
      set({ tour: step });
    },

    /**
     * @description
     * Open the command menu, over whichever dialog is open
     *
     * @param level - The id of what opens the level it is to open on, or null for the first one
     */
    openMenu(level: TNullable<string> = null): void {
      set({ menu: true, level });
    },

    /**
     * @description
     * Close the command menu
     *
     * @param restores - Whether the dialog or the preview it was opened over goes on, which it does unless given
     */
    closeMenu(restores: boolean = true): void {
      if (get().menu) {
        set({ menu: false, ...restores ? null : { preview: false, settings: false, customs: false, dialog: null } });
      }
    },

    /**
     * @description
     * Ask a question, and wait for the answer
     *
     * @param question - What to ask
     * @returns A promise that settles with the answer once the user gives it
     */
    async ask(question: TQuestion): Promise<TAnswer> {
      resolve?.(EAnswer.CANCEL);

      return new Promise((settle) => {
        resolve = settle;
        set({ question });
      });
    },

    /**
     * @description
     * Answer the question that is asked, which closes it
     *
     * @param answer - The answer the user gave
     */
    answer(answer: TAnswer): void {
      const settle = resolve;

      resolve = null;
      set({ question: null });
      settle?.(answer);
    },
  };
});
