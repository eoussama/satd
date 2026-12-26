import type { TNullable } from "@eoussama/core";
import type { ICatalogModel } from "@satd/catalog";



/**
 * @description
 * Finds a model in the catalog of those people have a name for, by its number. It gives null for one the catalog does not have.
 */
export type TFindModel = (model: number) => TNullable<ICatalogModel>;

/**
 * @description
 * A shelf of the model picker: models that belong together, under a name
 */
export interface IModelShelf {

  /**
   * @description
   * What tells the shelf from the others
   */
  readonly id: string;

  /**
   * @description
   * What the shelf is called
   */
  readonly title: string;

  /**
   * @description
   * Whether it is a part of the shelf above it that is none, as the boats are of the vehicles
   */
  readonly isPart: boolean;

  /**
   * @description
   * The models on it, in the order they are shown in
   */
  readonly models: ReadonlyArray<ICatalogModel>;
}
