/**
 * @description
 * Write a number with no more of its decimals than are of use, and the same one everywhere: whoever measures a text and then checks it is told one width of it
 *
 * @param value - The number
 * @param decimals - How many decimals it has at most, one unless given
 * @returns The number
 */
export function writeNumber(value: number, decimals: number = 1): string {
  const factor = 10 ** decimals;

  return String(Math.round(value * factor) / factor);
}
