import type { ReactNode } from "react";



/**
 * @description
 * Props of the OptionRow component
 */
export interface IOptionRowProps {

  /**
   * @description
   * What the option is called
   */
  label: string;

  /**
   * @description
   * What the option does as it is, in a sentence
   */
  hint: string;

  /**
   * @description
   * The id of what says what the option does, for the control to be described by
   */
  hintId: string;

  /**
   * @description
   * The control of the option, which is called the same as the option
   */
  children: ReactNode;
}
