/**
 * @description
 * How many bytes of a line the game reads at once in its definition files and its lists, one less than its buffer holds.
 * It reads a longer line in pieces, and takes each piece for a line.
 */
export const MAX_LINE_LENGTH = 511;
