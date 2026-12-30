/**
 * @description
 * What something is done to in a document: groups, each as one, and TextDraws by themselves.
 * What is in one of the groups goes with it, whether it is named here too or not.
 */
export interface IPicked {

  /**
   * @description
   * The ids of the groups
   */
  readonly groups: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the TextDraws
   */
  readonly textdraws: ReadonlyArray<string>;
}
