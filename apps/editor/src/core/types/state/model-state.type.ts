import type { TNullable } from "@eoussama/core";

import type { TFindModel } from "../model.type.ts";



/**
 * @description
 * The state of what models are called. The names people know models by come from the editor's own catalog.
 * The ones the user's game gives are for everything the catalog leaves out, which is most of the objects of the map.
 */
export interface IModelState {

  /**
   * @description
   * What the definition files of the game call each model, by its number. It is empty until the names were asked for.
   */
  names: ReadonlyMap<number, string>;

  /**
   * @description
   * What finds a model in the catalog, or null until that is loaded, which it is a moment after the editor shows
   */
  find: TNullable<TFindModel>;

  /**
   * @description
   * Take what the game calls its models from now on
   *
   * @param names - The name of each model, by its number
   */
  take: (names: ReadonlyMap<number, string>) => void;

  /**
   * @description
   * Take the catalog, once it is loaded
   *
   * @param find - What finds a model in it
   */
  know: (find: TFindModel) => void;
}
