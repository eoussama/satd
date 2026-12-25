import type { IChoice } from "../choice.type.ts";



/**
 * @description
 * Props of the OptionChoice component
 */
export interface IOptionChoiceProps<T extends string> {

  /**
   * @description
   * What the option is called
   */
  label: string;

  /**
   * @description
   * The value the option has
   */
  value: T;

  /**
   * @description
   * The values it can have, in the order they are offered
   */
  choices: ReadonlyArray<IChoice<T>>;

  /**
   * @description
   * Called with the value that is picked
   *
   * @param value - The value
   */
  onChange: (value: T) => void;
}
