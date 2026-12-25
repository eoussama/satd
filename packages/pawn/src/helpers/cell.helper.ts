import type { TNullable } from "@eoussama/core";



/**
 * @description
 * Bring a number into the 32 bits of a cell, as a whole number with a sign.
 * A fraction is dropped, what does not fit wraps around, and what is not finite becomes 0.
 *
 * @param value - The number to bring in
 * @returns The cell, a whole number from -2147483648 to 2147483647
 */
export function toCell(value: number): number {
  return Math.trunc(value) | 0;
}

/**
 * @description
 * Read the cell that holds a float32 as the whole number its 32 bits make.
 * It is what a script passes when it gives a float where a whole number is expected: the bits, unchanged.
 *
 * @param value - The float, which is first brought to a float32
 * @returns The bits of the float32 as a cell
 */
export function floatToCell(value: number): number {
  const view = new DataView(new ArrayBuffer(4));

  view.setFloat32(0, value);

  return view.getInt32(0);
}

/**
 * @description
 * Read a cell as the float32 its 32 bits make.
 * It is what a script passes when it gives a whole number under the tag of floats: Float:320 is not 320.0 but a
 * number next to zero.
 *
 * @param cell - The cell, which is first brought to 32 bits
 * @returns The float32 the bits of the cell make
 */
export function cellToFloat(cell: number): number {
  const view = new DataView(new ArrayBuffer(4));

  view.setInt32(0, cell);

  return view.getFloat32(0);
}

/**
 * @description
 * Read digits in a base into a cell the way the compiler does, one digit after another in 32 bits,
 * so that a number too large for a cell wraps around as it does in a compiled script
 *
 * @param digits - The digits to read, which may have underscores between them
 * @param base - The base the digits are in
 * @returns The cell
 */
function readDigits(digits: string, base: number): number {
  let cell = 0;

  for (const digit of digits.replaceAll("_", "")) {
    cell = (Math.imul(cell, base) + Number.parseInt(digit, base)) | 0;
  }

  return cell;
}

/**
 * @description
 * Read a whole number the way the compiler does: binary after 0b, hexadecimal after 0x, or decimal.
 * Underscores may stand between digits, and the prefix is in lower case.
 * A sign in front is not part of the number.
 * The cell is signed, so 0xFFFFFFFF is -1.
 *
 * @param text - The text to read
 * @returns The cell the compiler makes of the text, or null if the text is not a whole number to the compiler
 */
export function parseCellLiteral(text: string): TNullable<number> {
  if (/^0b[01_]*$/.test(text)) {
    return readDigits(text.slice(2), 2);
  }

  if (/^0x[\da-fA-F_]*$/.test(text)) {
    return readDigits(text.slice(2), 16);
  }

  return /^\d[\d_]*$/.test(text) ? readDigits(text, 10) : null;
}
