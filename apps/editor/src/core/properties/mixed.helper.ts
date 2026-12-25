/**
 * @description
 * What stands for a value that differs among the selected TextDraws, where a field would show the value they share
 */
export const MIXED: unique symbol = Symbol("mixed");

/**
 * @description
 * What stands for values that differ
 */
export type TMixed = typeof MIXED;

/**
 * @description
 * A value several things share, or the mark that they do not share one
 */
export type TShared<T> = T | TMixed;

/**
 * @description
 * Check if a shared value is the mark of values that differ
 *
 * @param value - The shared value
 * @returns True if the values differ, false if there is one value shared by all
 */
export function isMixed<T>(value: TShared<T>): value is TMixed {
  return value === MIXED;
}

/**
 * @description
 * Read the value several things share: the value of each when they all have the same, and the mark of values that differ otherwise.
 * Values are the same when nothing tells them apart, so a list or a record is only shared when it is the very same one:
 * what is read should be a number, a string or a boolean.
 *
 * @param items - The things to read from, at least one
 * @param read - Reads the value of one of them
 * @returns The value they share, or the mark that they differ, which no things at all also give
 */
export function getShared<I, T>(items: ReadonlyArray<I>, read: (item: I) => T): TShared<T> {
  const [first, ...others] = items;

  if (first === undefined) {
    return MIXED;
  }

  const value = read(first);

  return others.every(other => Object.is(read(other), value)) ? value : MIXED;
}
