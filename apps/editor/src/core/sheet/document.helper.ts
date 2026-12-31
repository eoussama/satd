import type { TNullable } from "@eoussama/core";
import type { TSheetProperty, TSheetScalar } from "@satd/dsl";
import type { IDocument, ITextDraw } from "@satd/model";

import type { ISheetPlace, ISheetReading, ISheetSaid } from "../types/sheet.type.ts";

import { getSheetFields, SHEET_PROPERTIES, toSheetTextDraw } from "@satd/dsl";
import { createDocument, EColorField, withNamedColor } from "@satd/model";
import { isSameGroups, toGroups } from "./groups.helper.ts";
import { isSameTextDraw } from "./same.helper.ts";



/**
 * @description
 * Tell what a rule goes by: the id it writes, or its name
 *
 * @param rule - The rule
 * @returns What it goes by
 */
function toKey(rule: ISheetPlace): string {
  return rule.claim === null ? `name ${rule.name}` : `id ${rule.claim}`;
}

/**
 * @description
 * Find the rule each rule of a text was before the text was changed. What comes before the change and what comes after it are the same rules.
 * Between the two a rule is the one that went by the same id or name, and where as many are left on both sides, as when one is given another name
 * letter by letter, they are the same ones in the same order.
 *
 * @param before - The rules before the change
 * @param after - The rules after it
 * @returns For each rule after the change, the place it had before, or -1 for one that is new
 */
export function pairRules(before: ReadonlyArray<ISheetPlace>, after: ReadonlyArray<ISheetPlace>): Array<number> {
  const [old, now] = [before.map(toKey), after.map(toKey)];
  const least = Math.min(old.length, now.length);
  let head = 0;
  let tail = 0;

  while (head < least && old[head] === now[head]) {
    head++;
  }

  while (tail < least - head && old[old.length - 1 - tail] === now[now.length - 1 - tail]) {
    tail++;
  }

  const pairs = now.map((_, index) => index < head ? index : index >= now.length - tail ? index + old.length - now.length : -1);
  const places = new Map<string, Array<number>>();

  // From the last to the first, so that the first of several that go by the same is the one that is taken next.
  for (let index = old.length - tail - 1; index >= head; index--) {
    const key = old[index] ?? "";

    places.set(key, [...places.get(key) ?? [], index]);
  }

  for (let index = head; index < now.length - tail; index++) {
    pairs[index] = places.get(now[index] ?? "")?.pop() ?? -1;
  }

  const left = [...places.values()].flat().sort((first, second) => first - second);
  const unpaired = pairs.flatMap((pair, index) => pair === -1 ? [index] : []);

  if (unpaired.length === left.length) {
    unpaired.forEach((index, place) => {
      pairs[index] = left[place] ?? -1;
    });
  }

  return pairs;
}

/**
 * @description
 * Have the colors of a TextDraw go on following what they did for as long as the text says the number they have. The text says nothing of palettes.
 *
 * @param said - The TextDraw as its rule says it
 * @param before - The TextDraw as it was
 * @returns The TextDraw with that, which is the very one that was said where it followed nothing
 */
function holdNamed(said: ITextDraw, before: ITextDraw): ITextDraw {
  return Object.values(EColorField).reduce((next, field) => next[field] === before[field] ? withNamedColor(next, field, before.named?.[field]) : next, said);
}

/**
 * @description
 * Have a TextDraw keep the values it had where some that are written for it cannot be read
 *
 * @param said - The TextDraw as its rule says it
 * @param before - The TextDraw as it was
 * @param unsaid - The values its rule writes, or has from a group, that cannot be read
 * @returns The TextDraw, which is the very one it was when nothing of it is another
 */
function holdUnsaid(said: ITextDraw, before: ITextDraw, unsaid: ReadonlyArray<string>): ITextDraw {
  if (unsaid.length === 0) {
    return isSameTextDraw(said, before) ? before : holdNamed(said, before);
  }

  const [fields, kept] = [getSheetFields(said), getSheetFields(before)];
  const held = new Set(unsaid);

  const values = SHEET_PROPERTIES.map(({ name }): readonly [TSheetProperty, ReadonlyArray<TSheetScalar>] => {
    return [name, fields[name].map((value, index) => held.has(`${name} ${index}`) ? kept[name][index] ?? value : value)];
  });

  const textdraw = { ...toSheetTextDraw(said.id, said.name, Object.fromEntries(values)), group: said.group };

  return isSameTextDraw(textdraw, before) ? before : holdNamed(textdraw, before);
}

/**
 * @description
 * Check if a rule leaves the same values unsaid as another
 *
 * @param first - A rule
 * @param second - Another rule
 * @returns True if it does, false otherwise
 */
function isSameUnsaid(first: ISheetPlace, second: ISheetPlace): boolean {
  return first.unsaid.length === second.unsaid.length && first.unsaid.every((value, index) => value === second.unsaid[index]);
}

/**
 * @description
 * Check if a rule stands in something ready-made that a line of cannot be read, which is what it was then with every part it has
 *
 * @param reading - What the text says
 * @param rule - The rule
 * @returns Whether it does, at any depth
 */
function isInUnread(reading: ISheetReading, rule: ISheetPlace): boolean {
  for (let group = rule.group; group !== null; group = reading.groups[group]?.parent ?? null) {
    if (reading.groups[group]?.isUnread === true) {
      return true;
    }
  }

  return false;
}

/**
 * @description
 * Have a TextDraw be the part it was, with the same of it its own
 *
 * @param textdraw - The TextDraw
 * @param before - What it was
 * @returns The TextDraw
 */
function holdPart(textdraw: ITextDraw, before: ITextDraw): ITextDraw {
  const { own, part } = before;

  return part === undefined ? textdraw : { ...textdraw, part, ...own === undefined ? null : { own } };
}

/**
 * @description
 * Make the document a text says. A value that cannot be read is what it was before, a TextDraw nothing changed is the very one it was,
 * and a text that does not name the document leaves the name it has. The palettes are those there were, with what followed them.
 *
 * @param reading - What the text says
 * @param name - What the document is called unless the text names it
 * @param before - What the text said before and the document it made then, or null when there was none
 * @returns The document, and for each of its TextDraws the place it had before, or -1 for one that is new
 */
export function toDocument(reading: ISheetReading, name: string, before: TNullable<ISheetSaid> = null): readonly [document: IDocument, pairs: ReadonlyArray<number>] {
  const pairs = before === null ? reading.rules.map(() => -1) : pairRules(before.reading.rules, reading.rules);

  const textdraws = reading.textdraws.map((said, index) => {
    const place = pairs[index] ?? -1;
    const rule = reading.rules[index];
    const [textdraw, was, old] = [before?.document.textdraws[place], before?.reading.textdraws[place], before?.reading.rules[place]];

    if (textdraw === undefined || rule === undefined || old === undefined) {
      return said;
    }

    const held = was === said && isSameUnsaid(rule, old) ? textdraw : holdUnsaid(said, textdraw, rule.unsaid);

    return rule.isLoose === true && isInUnread(reading, rule) ? holdPart(held, textdraw) : held;
  });

  return [createDocument({ name: reading.name ?? name, textdraws, groups: toGroups(reading, before?.document.groups), palettes: before?.document.palettes }), pairs];
}

/**
 * @description
 * Check if a text says a document: it names it so, or not at all, and has a rule for each of its TextDraws, in their order and in their groups,
 * that says every value of it, or writes one that cannot be read, and none that it is a part of a prefab where it is a part of nothing
 *
 * @param reading - What the text says
 * @param document - The document
 * @returns True if the text is one of the document, false otherwise
 */
export function isSaid(reading: ISheetReading, document: IDocument): boolean {
  return (reading.name === null || reading.name === document.name)
    && reading.textdraws.length === document.textdraws.length
    && isSameGroups(toGroups(reading, document.groups), document.groups)
    && !reading.rules.some(rule => rule.isLoose === true)
    && reading.textdraws.every((said, index) => {
      const textdraw = document.textdraws[index];

      return textdraw !== undefined && (said === textdraw || holdUnsaid(said, textdraw, reading.rules[index]?.unsaid ?? []) === textdraw);
    });
}
