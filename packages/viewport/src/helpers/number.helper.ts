/**
 * @description
 * Bring a number into the ones a camera can be made of.
 * One too large to hold stops at the largest a number holds, what is not a number becomes 0,
 * and a negative zero becomes the plain one.
 *
 * @param value - The number to bring in
 * @returns The number, finite
 */
export function toFinite(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }

  // Adding zero leaves every number as it is but the negative zero, which it turns into the plain one.
  return Math.min(Math.max(value, -Number.MAX_VALUE), Number.MAX_VALUE) + 0;
}
