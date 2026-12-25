import type { TNullable } from "@eoussama/core";



/**
 * @description
 * Find the first thing two values differ in, however deep it lies. A number is the same as another to the last bit:
 * a zero below zero is not a zero. It does what the matchers of a test do, in a small part of the time,
 * which is what comparing thousands of layouts takes.
 *
 * @param actual - A value
 * @param expected - What it is held to
 * @param path - Where the two were found, which is the top unless told otherwise
 * @returns Where the two differ and what each holds there, or null when they are the same
 */
export function findDifference(actual: unknown, expected: unknown, path: string = "it"): TNullable<string> {
  if (Object.is(actual, expected)) {
    return null;
  }

  if (typeof actual !== "object" || typeof expected !== "object" || actual === null || expected === null || Array.isArray(actual) !== Array.isArray(expected)) {
    return `${path} is ${JSON.stringify(actual)} and not ${JSON.stringify(expected)}`;
  }

  const keys = Object.keys(expected);

  if (Object.keys(actual).length !== keys.length) {
    return `${path} has ${Object.keys(actual).join(", ")} and not ${keys.join(", ")}`;
  }

  for (const key of keys) {
    const difference = key in actual
      ? findDifference(Reflect.get(actual, key), Reflect.get(expected, key), `${path}.${key}`)
      : `${path} has no ${key}`;

    if (difference !== null) {
      return difference;
    }
  }

  return null;
}
