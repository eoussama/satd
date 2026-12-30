/**
 * @description
 * What was typed and pressed in the search of a picker before what it shows was loaded
 */
export interface ITypedAhead {

  /**
   * @description
   * What was typed, as it stands in the field
   */
  readonly text: string;

  /**
   * @description
   * How many times the arrow down was pressed after that, which goes from the field to what is found and on from there
   */
  readonly rows: number;

  /**
   * @description
   * Whether Enter was pressed after that, which picks what the keys are on, or what is found first
   */
  readonly isEntered: boolean;
}
