import type { ICatalogModel } from "@satd/catalog";



/**
 * @description
 * Props of the ModelTile component
 */
export interface IModelTileProps {

  /**
   * @description
   * The model the tile offers
   */
  model: ICatalogModel;

  /**
   * @description
   * Which tile of the grid it is, counted from 0, by which the grid finds it
   */
  index: number;

  /**
   * @description
   * Whether the model is the one that is set
   */
  selected: boolean;

  /**
   * @description
   * Whether the Tab key stops at the tile. The arrow keys go from it to the others.
   */
  isStop: boolean;

  /**
   * @description
   * Whether the tile shows a picture of the model, which takes the user's game
   */
  isPictured: boolean;

  /**
   * @description
   * Called when the tile is picked
   */
  onPick: () => void;

  /**
   * @description
   * Called when it is pressed, to be dragged out of the picker from there. It is not dragged unless given.
   *
   * @param press - The press
   */
  onHold?: (press: PointerEvent) => void;
}
