import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";



/**
 * @description
 * The props of the tile of something the tool for prefabs puts on the canvas
 */
export interface IPutTileProps {

  /**
   * @description
   * What is in it, as it stands by itself. The picture is drawn again when this is another one.
   */
  document: IDocument;

  /**
   * @description
   * Why it cannot be put there, or null when it can
   */
  problem?: TNullable<string>;

  /**
   * @description
   * Whether there is something beside the name that it has to leave room for
   */
  hasMenu?: boolean;

  /**
   * @description
   * Whether it is what the tool puts on the canvas
   */
  selected: boolean;

  /**
   * @description
   * Whether it is the one of all the tiles that the Tab key goes to
   */
  isStop: boolean;

  /**
   * @description
   * Called when it is picked
   */
  onPick: () => void;

  /**
   * @description
   * Called when it is pressed, which can become a drag onto the canvas
   *
   * @param press - The press
   */
  onHold: (press: PointerEvent) => void;
}
