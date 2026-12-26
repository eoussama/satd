import type { ILibraryTexture } from "@satd/game";



/**
 * @description
 * The props of the sprite tile
 */
export interface ISpriteTileProps {

  /**
   * @description
   * The library of the texture, as its file is called without its extension
   */
  library: string;

  /**
   * @description
   * The texture the tile shows, with its size
   */
  texture: ILibraryTexture;

  /**
   * @description
   * Whether the texture is the one the sprite names now
   */
  selected: boolean;

  /**
   * @description
   * Whether the Tab key stops at the tile, which it does at one of a grid
   */
  isStop: boolean;

  /**
   * @description
   * Called when the texture is picked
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
