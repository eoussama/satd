import type { IPalette } from "@satd/model";



/**
 * @description
 * The props of a palette this browser keeps for every project
 */
export interface ISavedPaletteProps {

  /**
   * @description
   * The palette
   */
  readonly palette: IPalette;
}
