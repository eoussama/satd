/**
 * @description
 * One of the few values an option can have, as the row of the option offers it
 */
export interface IChoice<T> {

  /**
   * @description
   * The value
   */
  readonly value: T;

  /**
   * @description
   * What the value is called
   */
  readonly label: string;

  /**
   * @description
   * What the value does, in a sentence, which shows while the option has it
   */
  readonly hint: string;
}
