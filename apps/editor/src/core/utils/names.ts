/**
 * @description
 * How many names are said before the rest of them are counted
 */
const NAMES_SAID = 3;

/**
 * @description
 * Write names one after the other the way a sentence lists them: "a", "a and b", "a, b and c",
 * and "a, b, c and 4 others" when there are more than anyone reads
 *
 * @param names - The names, at least one
 * @returns The names, as a sentence says them
 */
export function joinNames(names: ReadonlyArray<string>): string {
  const others = names.length - NAMES_SAID;
  const said = others > 0 ? [...names.slice(0, NAMES_SAID), `${others} ${others === 1 ? "other" : "others"}`] : names;

  return said.length < 2 ? said.join("") : `${said.slice(0, -1).join(", ")} and ${said.at(-1)}`;
}
