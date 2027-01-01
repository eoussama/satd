import type { IMenuItem, IMenuListing, IMenuSection } from "../types/menu.type.ts";
import type { ISearch, ISearchable } from "./match.helper.ts";

import { t } from "@satd/language";
import { MENU_NEAREST } from "../consts/menu.const.ts";
import { scoreMatch, scoreNearness, toSearch, toSearchable } from "./match.helper.ts";



/**
 * @description
 * An item with how well it answers to what is typed
 */
export interface IScoredItem {

  /**
   * @description
   * The item
   */
  readonly item: IMenuItem;

  /**
   * @description
   * How well it answers, more being better
   */
  readonly score: number;
}

/**
 * @description
 * How many items are looked through for letters left out and slips of a finger beside what answers to the letter.
 * More than that are only when nothing does.
 */
const LENIENT_LIMIT = 3000;

/**
 * @description
 * How well something has to answer to the letter for nothing to be looked for with letters left out or a slip of a finger:
 * whoever typed the very word made none
 */
const SURE_SCORE = 60;

/**
 * @description
 * How much less an item is worth that cannot be done now: something that can comes first, unless it has little to do with what is typed.
 * One whose very name was typed, all words of it, is worth no less: it says why it cannot be done, and Enter does not do something else in its place.
 */
const PROBLEM_WEIGHT = 45;

/**
 * @description
 * How near something has to come to what is typed to be offered in place of what was looked for, from 0 to 1
 */
const NEAR_ENOUGH = 0.25;

/**
 * @description
 * What each item is searched by. An item is never changed in place, so it is worked out once for as long as the item is around.
 */
const subjects = new WeakMap<IMenuItem, ISearchable>();

/**
 * @description
 * Tell what an item is searched by: its title, its other names and where it belongs, or what it says it is searched by
 *
 * @param item - The item
 * @returns What is held against a search
 */
function toSubject(item: IMenuItem): ISearchable {
  const known = subjects.get(item);

  if (known !== undefined) {
    return known;
  }

  const subject = item.sought === undefined ? toSearchable(item.title, item.words, item.place) : toSearchable(item.sought, item.words);

  subjects.set(item, subject);

  return subject;
}

/**
 * @description
 * Put things together that have the same key
 *
 * @param things - The things
 * @param toKey - Tells the key of one
 * @returns The things of each key in the order they were in, the keys in the order they are first met in
 */
export function groupBy<T, K>(things: ReadonlyArray<T>, toKey: (thing: T) => K): Map<K, Array<T>> {
  const groups = new Map<K, Array<T>>();

  for (const thing of things) {
    const key = toKey(thing);
    const group = groups.get(key);

    if (group === undefined) {
      groups.set(key, [thing]);
    }
    else {
      group.push(thing);
    }
  }

  return groups;
}

/**
 * @description
 * Work out ahead what some items are searched by, for the first letter that is typed not to wait for it
 *
 * @param items - The items
 */
export function prepareItems(items: ReadonlyArray<IMenuItem>): void {
  items.forEach(toSubject);
}

/**
 * @description
 * Find the items that answer to a search
 *
 * @param items - The items
 * @param search - What is searched for
 * @param isLenient - Whether letters may be left out and a finger may slip
 * @returns The ones that do, each with how well, in the order they were given
 */
export function scoreItems(items: ReadonlyArray<IMenuItem>, search: ISearch, isLenient: boolean): Array<IScoredItem> {
  const found: Array<IScoredItem> = [];

  for (const item of items) {
    const subject = toSubject(item);
    const score = scoreMatch(subject, search, isLenient);
    const isNamed = search.words.length > 1 && [subject.title, ...subject.words].some(({ letters }) => letters === search.whole);

    if (score > 0) {
      found.push({ item, score: score + (item.weight ?? 0) - ((item.problem ?? null) === null || isNamed ? 0 : PROBLEM_WEIGHT) });
    }
  }

  return found;
}

/**
 * @description
 * Find the items that answer to a search: those that do to the letter, and beside them those that do with letters left out
 * or a slip of a finger, unless something is what was typed for sure
 *
 * @param items - The items
 * @param search - What is searched for
 * @returns The ones that do, each with how well, in the order they were given
 */
export function findItems(items: ReadonlyArray<IMenuItem>, search: ISearch): Array<IScoredItem> {
  const strict = scoreItems(items, search, false);
  const isSure = items.length > LENIENT_LIMIT ? strict.length > 0 : strict.some(({ score }) => score >= SURE_SCORE);

  return isSure ? strict : scoreItems(items, search, true);
}

/**
 * @description
 * Put items that answer to a search in order, the best first. Two that answer as well stay in the order they were in,
 * so that the same letters always give the same list.
 *
 * @param found - The items with how well each answers
 * @returns The items in order
 */
export function sortItems(found: ReadonlyArray<IScoredItem>): Array<IScoredItem> {
  return found.toSorted((first, second) => second.score - first.score);
}

/**
 * @description
 * Find the items that come nearest to a search nothing answers to
 *
 * @param items - The items
 * @param search - What is searched for
 * @returns A few of them, the nearest first, or none when nothing comes near
 */
export function findNearest(items: ReadonlyArray<IMenuItem>, search: ISearch): Array<IMenuItem> {
  return sortItems(items.map(item => ({ item, score: scoreNearness(toSubject(item), search) })))
    .filter(({ score }) => score >= NEAR_ENOUGH)
    .slice(0, MENU_NEAREST)
    .map(({ item }) => item);
}

/**
 * @description
 * Say that nothing answers to what is typed
 *
 * @param text - What is typed
 * @param hasNearest - Whether something that comes near follows
 * @returns What to say
 */
export function describeNothing(text: string, hasNearest: boolean): string {
  return t(hasNearest ? "commandMenu.nothingIsCalledNearest" : "commandMenu.nothingIsCalled", { text: text.trim() });
}

/**
 * @description
 * List items under their headings, or what of them answers to what is typed, the best first and with no heading between them.
 * When nothing answers it says so, and offers what comes nearest.
 *
 * @param sections - The items, under their headings
 * @param text - What is typed
 * @returns What to list
 */
export function filterSections(sections: ReadonlyArray<IMenuSection>, text: string): IMenuListing {
  if (text.trim() === "") {
    return { sections: sections.filter(section => section.rows.length > 0), note: null };
  }

  const search = toSearch(text);
  const items = sections.flatMap(section => section.rows);
  const found = findItems(items, search);

  if (found.length > 0) {
    return { sections: [{ title: null, rows: sortItems(found).map(({ item }) => item) }], note: null };
  }

  const nearest = items.length > LENIENT_LIMIT ? [] : findNearest(items, search);

  return { sections: nearest.length === 0 ? [] : [{ title: null, rows: nearest }], note: describeNothing(text, nearest.length > 0), isNear: true };
}
