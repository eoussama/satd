/**
 * @description
 * A few numbers that tell one width table from another without holding its widths
 */
export interface IFontFingerprint {

  /**
   * @description
   * What the 208 proportional widths add up to
   */
  readonly sum: number;

  /**
   * @description
   * A hash of the table as the game keeps it, the widths and the two values after them, in order.
   * It is an unsigned 32-bit number.
   */
  readonly hash: number;
}
