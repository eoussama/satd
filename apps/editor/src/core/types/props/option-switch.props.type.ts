/**
 * @description
 * Props of the OptionSwitch component
 */
export interface IOptionSwitchProps {

  /**
   * @description
   * What the option is called
   */
  label: string;

  /**
   * @description
   * What the option does, in a sentence
   */
  hint: string;

  /**
   * @description
   * Whether the option is on
   */
  checked: boolean;

  /**
   * @description
   * Called when the option is turned on or off
   *
   * @param checked - Whether it is on from now on
   */
  onChange: (checked: boolean) => void;
}
