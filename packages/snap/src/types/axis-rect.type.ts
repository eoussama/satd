/**
 * @description
 * A rectangle as one axis sees it: where it starts and ends on that axis, and on the other
 */
export interface IAxisRect {

  /**
   * @description
   * Where it starts on the axis
   */
  readonly start: number;

  /**
   * @description
   * Where it ends on the axis
   */
  readonly end: number;

  /**
   * @description
   * Where it starts on the other axis
   */
  readonly crossStart: number;

  /**
   * @description
   * Where it ends on the other axis
   */
  readonly crossEnd: number;
}
