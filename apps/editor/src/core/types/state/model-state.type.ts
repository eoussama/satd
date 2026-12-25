/**
 * @description
 * The state of what the user's game calls its models. The names people know models by come from the editor's own catalog.
 * These are the ones for everything the catalog leaves out, which is most of the objects of the map.
 */
export interface IModelState {

  /**
   * @description
   * What the definition files of the game call each model, by its number. It is empty until the names were asked for.
   */
  names: ReadonlyMap<number, string>;

  /**
   * @description
   * Take what the game calls its models from now on
   *
   * @param names - The name of each model, by its number
   */
  take: (names: ReadonlyMap<number, string>) => void;
}
