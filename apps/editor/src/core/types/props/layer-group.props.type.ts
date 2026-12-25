import type { TScope } from "@satd/model";



/**
 * @description
 * Props of the LayerGroup component
 */
export interface ILayerGroupProps {

  /**
   * @description
   * The scope the row heads
   */
  scope: TScope;

  /**
   * @description
   * How many TextDraws the scope has
   */
  count: number;

  /**
   * @description
   * How far the row is from the top of the list, in CSS pixels
   */
  top: number;
}
