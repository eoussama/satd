/**
 * @description
 * Props of the PlaySwitch component
 */
export interface IPlaySwitchProps {

  /**
   * @description
   * What it switches, in a word or two
   */
  label: string;

  /**
   * @description
   * What that does, in a few words, for its tooltip
   */
  hint: string;

  /**
   * @description
   * Whether it is on
   */
  checked: boolean;

  /**
   * @description
   * Called when it is switched
   *
   * @param checked - Whether it is on from now on
   */
  onChange: (checked: boolean) => void;
}
