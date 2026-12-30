/**
 * @description
 * What was typed in the search of a picker before what it shows was loaded
 */
export interface ITypedAhead {

  /**
   * @description
   * What was typed, as it stands in the field
   */
  readonly text: string;

  /**
   * @description
   * Whether Enter was pressed on it, which picks what is found first as soon as anything can be found
   */
  readonly isEntered: boolean;
}
