import type { TPieceGroup } from "@satd/prefab";



/**
 * @description
 * The props of a component about things that are ready-made and selected
 */
export interface IPiecesProps {

  /**
   * @description
   * Their groups, all of one kind
   */
  pieces: ReadonlyArray<TPieceGroup>;
}
