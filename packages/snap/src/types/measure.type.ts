import type { ISnapGap } from "./snap.type.ts";



/**
 * @description
 * How far one rectangle is from another, as the lines that show it
 */
export interface IMeasure {

  /**
   * @description
   * The distances. Where the two rectangles are apart along one axis it is the gap between them, where they are apart along both
   * it is one along each, x before y, and where one lies in the other or over a part of it, how far each side is from the same side of the other:
   * the left, the right, the top and the bottom one.
   */
  readonly gaps: ReadonlyArray<ISnapGap>;

  /**
   * @description
   * The lines that lead from where a distance ends to the corner it is measured to, which lies beside it. They measure nothing,
   * and there is one for each distance where the rectangles are apart along both axes, and none otherwise.
   */
  readonly leads: ReadonlyArray<ISnapGap>;
}
