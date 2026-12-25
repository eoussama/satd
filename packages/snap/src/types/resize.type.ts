/**
 * @description
 * How a rectangle is resized by one of its handles
 */
export interface IResizeOptions {

  /**
   * @description
   * Whether the rectangle keeps the ratio of its width to its height.
   * A rectangle without a width or a height has no ratio to keep.
   */
  readonly keepRatio?: boolean;
}
