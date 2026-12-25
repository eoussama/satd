import type { TNullable } from "@eoussama/core";

import type { TAnswer } from "../core/enums/answer.enum.ts";
import type { TSettingsSection } from "../core/enums/settings-section.enum.ts";
import type { IQuestion } from "../core/types/question.type.ts";
import type { IDialogState } from "../core/types/state/dialog-state.type.ts";

import { create } from "zustand";
import { EAnswer } from "../core/enums/answer.enum.ts";
import { ESettingsSection } from "../core/enums/settings-section.enum.ts";



/**
 * @description
 * State management store for what the editor shows over itself.
 * It starts with the settings dialog closed, on its first section, with the custom models closed and nothing asked.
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
      set({ settings: true, section });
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
     */
    openCustoms(): void {
      set({ customs: true });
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
     * Ask a question, and wait for the answer
     *
     * @param question - What to ask
     * @returns A promise that settles with the answer once the user gives it
     */
    async ask(question: IQuestion): Promise<TAnswer> {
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
