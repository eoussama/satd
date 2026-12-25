/**
 * @description
 * Props of the OptionName component
 */
export interface IOptionNameProps {

  /**
   * @description
   * What the option is called
   */
  label: string;

  /**
   * @description
   * What the name is of, in a sentence
   */
  hint: string;

  /**
   * @description
   * The name as it was typed
   */
  value: string;

  /**
   * @description
   * Called with each change of the name
   *
   * @param value - The name as it is typed
   */
  onChange: (value: string) => void;
}
