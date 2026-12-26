import type { TNullable } from "@eoussama/core";

import type { TAnswer } from "../core/enums/answer.enum.ts";
import type { TDialog } from "../core/enums/dialog.enum.ts";
import type { TSettingsSection } from "../core/enums/settings-section.enum.ts";
import type { TQuestion } from "../core/types/question.type.ts";
import type { IDialogState } from "../core/types/state/dialog-state.type.ts";

import { create } from "zustand";
import { EAnswer } from "../core/enums/answer.enum.ts";
import { ESettingsSection } from "../core/enums/settings-section.enum.ts";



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
     * Whether the command menu is open
     */
    menu: false,

    /**
     * @description
     * The dialog the command menu took the place of
     */
    behind: null,

    /**
     * @description
     * What the editor is asking now
     */
    question: null,

    /**
     * @description
     * Open the settings dialog
     *
     * @param section - The section to open it on, the one it showed last unless given
     */
    openSettings(section: TSettingsSection = get().section): void {
      set({ settings: true, section, customs: false, dialog: null, menu: false, behind: null });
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
      set({ customs: true, giving, settings: false, dialog: null, menu: false, behind: null });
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
      set({ dialog, settings: false, customs: false, menu: false, behind: null });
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
     * Open the command menu, in the place of whichever dialog is open
     */
    openMenu(): void {
      const { behind, customs, dialog, giving, menu, settings } = get();
      const isOver = settings || customs || dialog !== null;

      set({ menu: true, behind: menu ? behind : isOver ? { customs, dialog, giving, settings } : null, settings: false, customs: false, dialog: null });
    },

    /**
     * @description
     * Close the command menu
     *
     * @param restores - Whether the dialog it took the place of comes back, which it does unless given
     */
    closeMenu(restores: boolean = true): void {
      const { behind, menu } = get();

      if (menu) {
        set({ menu: false, behind: null, ...restores ? behind : null });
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
