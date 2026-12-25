import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TSeverity } from "@satd/model";



/**
 * @description
 * Props of the LayerRow component
 */
export interface ILayerRowProps {

  /**
   * @description
   * The TextDraw of the row
   */
  textdraw: ITextDraw;

  /**
   * @description
   * How far the row is from the top of the list, in CSS pixels
   */
  top: number;

  /**
   * @description
   * Which row of the list it is among the rows of TextDraws, counted from 1
   */
  position: number;

  /**
   * @description
   * How many rows of TextDraws the list has
   */
  count: number;

  /**
   * @description
   * Whether the TextDraw is selected
   */
  selected: boolean;

  /**
   * @description
   * Whether the row is the one the arrow keys move from
   */
  active: boolean;

  /**
   * @description
   * How much the worst issue of the TextDraw matters, or null when it has none
   */
  severity: TNullable<TSeverity>;

  /**
   * @description
   * Whether the name of the TextDraw is a field
   */
  renaming: boolean;

  /**
   * @description
   * Whether the row is being dragged to another place of the list
   */
  dragged: boolean;

  /**
   * @description
   * Called once the renaming is over
   *
   * @param left - Whether the field was left for something else, rather than closed from the keyboard
   */
  onRenamed: (left: boolean) => void;
}
