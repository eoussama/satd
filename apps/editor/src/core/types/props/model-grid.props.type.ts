import type { ICatalogModel } from "@satd/catalog";

import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * Props of the ModelGrid component
 */
export interface IModelGridProps {

  /**
   * @description
   * What the grid is called for whoever does not see what it stands beside
   */
  title: string;

  /**
   * @description
   * The models it offers, in the order they are shown in
   */
  models: ReadonlyArray<ICatalogModel>;

  /**
   * @description
   * The number of the model that is set, or the mark that the selected TextDraws differ
   */
  value: TShared<number>;

  /**
   * @description
   * Called with the number of the model that is picked
   *
   * @param model - The number of the model
   */
  onPick: (model: number) => void;

  /**
   * @description
   * Called when a model is pressed, which can be dragged out of the picker from there. None is dragged unless given.
   *
   * @param model - The number of the model
   * @param name - What it is called
   * @param press - The press
   */
  onHold?: (model: number, name: string, press: PointerEvent) => void;
}
