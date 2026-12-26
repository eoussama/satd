import type { TNullable } from "@eoussama/core";

import type { TAnswer } from "../../enums/answer.enum.ts";
import type { TDialog } from "../../enums/dialog.enum.ts";
import type { TSettingsSection } from "../../enums/settings-section.enum.ts";
import type { TQuestion } from "../question.type.ts";



/**
 * @description
 * Which dialog was open, as it was, before something took its place
 */
export type TDialogBehind = Pick<IDialogState, "customs" | "dialog" | "giving" | "settings">;

/**
 * @description
 * The state of what the editor shows over itself: the settings dialog, a dialog work goes out or comes in through, the command menu,
 * and the question it asks before doing something. It is for the session, and nothing of it is kept.
 */
export interface IDialogState {

  /**
   * @description
   * Whether the settings dialog is open
   */
  settings: boolean;

  /**
   * @description
   * The section the settings dialog shows, which it opens on again
   */
  section: TSettingsSection;

  /**
   * @description
   * Whether the dialog of the custom models of the project is open
   */
  customs: boolean;

  /**
   * @description
   * The number of the custom model whose files that dialog asks for, or null when it asks for another model
   */
  giving: TNullable<number>;

  /**
   * @description
   * Which of the dialogs that export and import is open, or null while none is
   */
  dialog: TNullable<TDialog>;

  /**
   * @description
   * Whether the command menu is open
   */
  menu: boolean;

  /**
   * @description
   * The dialog the command menu took the place of, which comes back once the menu is left with nothing done, or null when there was none
   */
  behind: TNullable<TDialogBehind>;

  /**
   * @description
   * What the editor is asking now, or null while it asks nothing
   */
  question: TNullable<TQuestion>;

  /**
   * @description
   * Open the settings dialog, on the section it showed last unless one is given, in place of any other dialog
   *
   * @param section - The section to open it on
   */
  openSettings: (section?: TSettingsSection) => void;

  /**
   * @description
   * Close the settings dialog
   */
  closeSettings: () => void;

  /**
   * @description
   * Show a section of the settings dialog
   *
   * @param section - The section to show
   */
  showSection: (section: TSettingsSection) => void;

  /**
   * @description
   * Open the dialog of the custom models of the project, in place of any other dialog
   *
   * @param giving - The number of the model whose files it asks for, or null for another model, which it is unless given
   */
  openCustoms: (giving?: TNullable<number>) => void;

  /**
   * @description
   * Close the dialog of the custom models of the project
   */
  closeCustoms: () => void;

  /**
   * @description
   * Open one of the dialogs that export and import, in place of any other dialog
   *
   * @param dialog - Which dialog
   */
  openDialog: (dialog: TDialog) => void;

  /**
   * @description
   * Close the dialog that exports or imports
   */
  closeDialog: () => void;

  /**
   * @description
   * Open the command menu, in place of any other dialog
   */
  openMenu: () => void;

  /**
   * @description
   * Close the command menu. Closed already, nothing happens.
   *
   * @param restores - Whether the dialog it took the place of comes back, which it does unless given
   */
  closeMenu: (restores?: boolean) => void;

  /**
   * @description
   * Ask a question, and wait for the answer. A question asked while another waits takes its place,
   * and the one that waited is answered as canceled.
   *
   * @param question - What to ask
   * @returns A promise that settles with the answer once the user gives it
   */
  ask: (question: TQuestion) => Promise<TAnswer>;

  /**
   * @description
   * Answer the question that is asked, which closes it. Without a question nothing happens.
   *
   * @param answer - The answer the user gave
   */
  answer: (answer: TAnswer) => void;
}
