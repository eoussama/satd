import type { TNullable } from "@eoussama/core";
import type { ReactNode } from "react";

import type { TDialog } from "../../enums/dialog.enum.ts";



/**
 * @description
 * Props of the PasswordDialog component
 */
export interface IPasswordDialogProps {

  /**
   * @description
   * Which dialog it is
   */
  dialog: TDialog;

  /**
   * @description
   * What it is called
   */
  title: string;

  /**
   * @description
   * What the password is for
   */
  description: string;

  /**
   * @description
   * What the button that goes on with the password says, with its icon
   */
  children: ReactNode;

  /**
   * @description
   * Goes on with the password, in the very press that asks for it
   *
   * @param password - The password
   * @param isAsked - Tells whether the dialog still asks, as what is done with a password takes a while and the user can give up meanwhile
   * @returns A promise that settles with what is wrong with the password, or with null once all is done and the dialog is closed
   */
  onSubmit: (password: string, isAsked: () => boolean) => Promise<TNullable<string>>;
}
