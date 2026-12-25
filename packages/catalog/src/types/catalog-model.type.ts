import type { TModelGroup, TVehicleCategory } from "../enums/index.ts";



/**
 * @description
 * A model a preview can show, with the names people know it by
 */
export interface ICatalogModel {

  /**
   * @description
   * The model number, which is what a script gives a preview
   */
  readonly id: number;

  /**
   * @description
   * What people call it
   */
  readonly name: string;

  /**
   * @description
   * What the game calls it: the name its definition gives, which is that of its model file without the extension
   */
  readonly modelName: string;

  /**
   * @description
   * Other names it goes by, none for most
   */
  readonly aliases: ReadonlyArray<string>;

  /**
   * @description
   * What it is to someone who looks for it
   */
  readonly group: TModelGroup;
}

/**
 * @description
 * A vehicle a preview can show
 */
export interface ICatalogVehicle extends ICatalogModel {

  /**
   * @description
   * What sort of vehicle it is
   */
  readonly category: TVehicleCategory;
}
