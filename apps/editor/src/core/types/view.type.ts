import type { TViewOption } from "../enums/view-option.enum.ts";



/**
 * @description
 * The options of the view: what is shown over the canvas beside the document, whether things snap,
 * and whether the document is shown in outline
 */
export interface IViewOptions extends Readonly<Record<TViewOption, boolean>> {

  /**
   * @description
   * How far apart the lines of the grid are, in canvas units, from GRID_SIZE_MIN to GRID_SIZE_MAX
   */
  readonly gridSize: number;
}
