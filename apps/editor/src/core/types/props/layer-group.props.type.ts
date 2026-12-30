import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { ILayerGroupRow } from "../layer.type.ts";



/**
 * @description
 * Props of the LayerGroup component
 */
export interface ILayerGroupProps {

  /**
   * @description
   * The row: the group, where it stands and what is in it
   */
  row: ILayerGroupRow;

  /**
   * @description
   * How far the row is from the top of the list, in CSS pixels
   */
  top: number;

  /**
   * @description
   * Whether the group is selected as one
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
   * How much the worst issue of what is in it matters while it is closed, or null when there is none or its rows show it
   */
  severity: TNullable<TSeverity>;

  /**
   * @description
   * Whether the group is being renamed, in a field the list has where the name stands
   */
  renaming: boolean;

  /**
   * @description
   * Whether the row is being dragged to another place of the list
   */
  dragged: boolean;
}
