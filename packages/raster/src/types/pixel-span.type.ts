/**
 * @description
 * The pixels a rectangle covers along one axis: columns of the surface, or rows of it
 */
export interface IPixelSpan {

  /**
   * @description
   * The first pixel that is covered
   */
  readonly start: number;

  /**
   * @description
   * The pixel right after the last one that is covered. It is the same as the start when none is.
   */
  readonly end: number;
}
