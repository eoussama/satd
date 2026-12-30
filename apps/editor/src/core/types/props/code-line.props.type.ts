/**
 * @description
 * Props of the CodeLine component
 */
export interface ICodeLineProps {

  /**
   * @description
   * The line of code
   */
  code: string;

  /**
   * @description
   * What the button that copies it is called, such as "Copy the callback"
   */
  label: string;

  /**
   * @description
   * What is said once the clipboard has it
   */
  said: string;
}
