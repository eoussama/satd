/**
 * @description
 * The lengths of time an age is told in, from the longest, each in milliseconds
 */
const UNITS: ReadonlyArray<readonly [unit: Intl.RelativeTimeFormatUnit, length: number]> = [
  ["year", 365 * 24 * 60 * 60 * 1000],
  ["month", 30 * 24 * 60 * 60 * 1000],
  ["week", 7 * 24 * 60 * 60 * 1000],
  ["day", 24 * 60 * 60 * 1000],
  ["hour", 60 * 60 * 1000],
  ["minute", 60 * 1000],
];

/**
 * @description
 * Writes how long ago something was, the way people say it: "5 minutes ago", "yesterday", "last week"
 */
const AGES = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/**
 * @description
 * Tell how long ago a project was edited, the way people say it: in the longest length of time it is at least one of,
 * as in "3 hours ago" or "yesterday". Less than a minute ago is just now, and so is a time that is yet to come,
 * which a clock that was set back makes of one.
 *
 * @param time - When the project was edited, in milliseconds since the first of January 1970
 * @param now - The time it is, in the same count
 * @returns How long ago that was
 */
export function formatAge(time: number, now: number): string {
  const elapsed = now - time;
  const found = UNITS.find(([, length]) => elapsed >= length);

  if (found === undefined) {
    return "just now";
  }

  const [unit, length] = found;

  return AGES.format(-Math.floor(elapsed / length), unit);
}

/**
 * @description
 * Count the TextDraws of a project, the way a list says it
 *
 * @param count - How many TextDraws the project has
 * @returns The count with what is counted, as in "1 TextDraw" or "12 TextDraws"
 */
export function formatCount(count: number): string {
  return `${count} ${count === 1 ? "TextDraw" : "TextDraws"}`;
}
