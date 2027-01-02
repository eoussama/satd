import type { TNullable } from "@eoussama/core";



/**
 * @description
 * Props of the PasswordField component
 */
export interface IPasswordFieldProps {

  /**
   * @description
   * What is typed in it
   */
  value: string;

  /**
   * @description
   * What is wrong with that, or null for nothing
   */
  problem: TNullable<string>;

  /**
   * @description
   * Called with what is typed in it, as it changes
   *
   * @param value - What is typed in it then
   */
  onChange: (value: string) => void;
}
