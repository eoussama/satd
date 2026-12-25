import { ID_SEPARATOR } from "../consts/index.ts";



/**
 * @description
 * Give the id a name gives a TextDraw: the name itself, or the name with #2, #3 and so on,
 * the first that no TextDraw above it has. It is the id of a rule that writes none, so an editor that gives
 * a new TextDraw this id gives it one that never has to be written.
 * Going through a whole document, the ids only grow in number, so the search for a name can pick up where
 * the last one for that name stopped: that is what the last parameter keeps.
 * See "Ids" in docs/dsl.md.
 *
 * @param name - The name of the TextDraw
 * @param taken - The ids of the TextDraws above it
 * @param cursors - The number the search for each name last stopped at, kept by whoever derives the ids of a
 * document in order, and updated here. Every search starts at 2 if not given.
 * @returns The id
 */
export function toDerivedId(name: string, taken: ReadonlySet<string>, cursors: Map<string, number> = new Map()): string {
  if (!taken.has(name)) {
    return name;
  }

  let count = cursors.get(name) ?? 2;

  while (taken.has(`${name}${ID_SEPARATOR}${count}`)) {
    count++;
  }

  cursors.set(name, count);

  return `${name}${ID_SEPARATOR}${count}`;
}
