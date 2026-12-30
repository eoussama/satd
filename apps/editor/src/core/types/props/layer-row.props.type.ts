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
   * How many groups it is in
   */
  depth: number;

  /**
   * @description
   * Which row it is of those that stand in the same group and scope, counted from 1
   */
  position: number;

  /**
   * @description
   * How many rows stand there
   */
  count: number;

  /**
   * @description
   * Whether the TextDraw is selected by itself
   */
  selected: boolean;

  /**
   * @description
   * Whether it is selected with a group around it, which is selected as one
   */
  within: boolean;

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
   * Whether the TextDraw is being renamed, in a field the list has where the name stands
   */
  renaming: boolean;

  /**
   * @description
   * Whether the row is being dragged to another place of the list
   */
  dragged: boolean;
}
