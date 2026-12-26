import type { TNullable } from "@eoussama/core";



/*
 * What a part of the editor has of a project beside the stores, such as where the field of the text was scrolled to or what was laid out.
 * It is of the project and not of the window, so it goes with the tab: it is read as the tab is left and handed back as it is gone to.
 * A part says so itself for as long as it is there, and nothing else has to know of it.
 */

/**
 * @description
 * What a part of the editor does as another project takes the place of the one that shows
 */
export interface ITabKeeper<T> {

  /**
   * @description
   * Read what there is of the project that is left
   *
   * @returns What is to be kept, which the part changes no more
   */
  readonly read: () => T;

  /**
   * @description
   * Take what was kept of the project that is gone to. The stores hold that project by then, and nobody was told of it yet.
   *
   * @param kept - What was read as it was left, or null for one nothing is kept of
   */
  readonly take: (kept: TNullable<T>) => void;
}

/**
 * @description
 * The parts that keep something, each under its name
 */
const keepers = new Map<string, ITabKeeper<unknown>>();

/**
 * @description
 * Have a part of the editor keep something with each project that is open
 *
 * @param name - What the part is called, which no other is
 * @param keeper - What reads it and takes it back
 * @returns Ends it
 */
export function keepWithTab<T>(name: string, keeper: ITabKeeper<T>): () => void {
  // What is handed back under a name is what the part of that name read.
  const known: ITabKeeper<unknown> = { read: keeper.read, take: kept => keeper.take(kept as TNullable<T>) };

  keepers.set(name, known);

  return () => {
    if (keepers.get(name) === known) {
      keepers.delete(name);
    }
  };
}

/**
 * @description
 * Read what every part has of the project that is left
 *
 * @returns What each has, under the name of the part
 */
export function readKept(): ReadonlyMap<string, unknown> {
  return new Map(Array.from(keepers, ([name, keeper]) => [name, keeper.read()]));
}

/**
 * @description
 * Hand every part what it had of the project that is gone to
 *
 * @param kept - What each had, under the name of the part
 */
export function handBack(kept: ReadonlyMap<string, unknown>): void {
  keepers.forEach((keeper, name) => keeper.take(kept.get(name) ?? null));
}
