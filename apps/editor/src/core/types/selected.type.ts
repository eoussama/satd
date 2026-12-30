/**
 * @description
 * What is selected: TextDraws, and the groups that are selected as one
 */
export interface ISelected {

  /**
   * @description
   * The ids of the TextDraws, those in the selected groups included
   */
  readonly selection: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the groups, none of them in another
   */
  readonly selectedGroups: ReadonlyArray<string>;
}
