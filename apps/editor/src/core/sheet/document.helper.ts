import type { TNullable } from "@eoussama/core";
import type { TSheetProperty, TSheetScalar } from "@satd/dsl";
import type { IDocument, IPalette, ITextDraw } from "@satd/model";

import type { ISheetPlace, ISheetReading, ISheetSaid } from "../types/sheet.type.ts";
import type { IPairing } from "./palettes.helper.ts";

import { isDefined } from "@eoussama/core";
import { COLOR_FIELDS, getSheetFields, SETTING_FIELDS, SHEET_PROPERTIES, toSheetTextDraw } from "@satd/dsl";
import { createDocument, getNamedColor, settleColors, withNamedColor, withTextDrawSetting } from "@satd/model";
import { isSameGroups, toGroups } from "./groups.helper.ts";
import { createLink, isSaidPalettes, linkSetting, matchPalettes, pairPalettes } from "./palettes.helper.ts";
import { isSameTextDraw } from "./same.helper.ts";
import { isSaidSettings, omitSettings, putSettings } from "./settings.helper.ts";



/**
 * @description
 * The TextDraw of the document that what a text says of one was written from, for as long as anybody has what it says.
 * With thousands of them that follow a palette most are told to be the same by this alone.
 */
const writtenFrom = new WeakMap<ITextDraw, ITextDraw>();

/**
 * @description
 * Note which TextDraw of the document something a text says is, once the two were held against each other. One whose colors are all free is the very same
 * on both sides, and needs no note.
 *
 * @param said - The TextDraw as the text says it
 * @param textdraw - The TextDraw of the document
 */
export function noteWritten(said: ITextDraw, textdraw: ITextDraw): void {
  writtenFrom.set(said, textdraw);
}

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
 * Have a TextDraw keep the values it had where some that are written for it cannot be read. A color that cannot be goes on following what it did, and what takes a setting of a prefab goes on taking it.
 *
 * @param said - The TextDraw as its rule says it
 * @param before - The TextDraw as it was
 * @param unsaid - The values its rule writes, or has from a group, that cannot be read
 * @returns The TextDraw, which is the very one it was when nothing of it is another
 */
function holdUnsaid(said: ITextDraw, before: ITextDraw, unsaid: ReadonlyArray<string>): ITextDraw {
  if (unsaid.length === 0) {
    return isSameTextDraw(said, before) ? before : said;
  }

  const [fields, kept] = [getSheetFields(said), getSheetFields(before)];
  const held = new Set(unsaid);

  const values = SHEET_PROPERTIES.map(({ name }): readonly [TSheetProperty, ReadonlyArray<TSheetScalar>] => {
    return [name, fields[name].map((value, index) => held.has(`${name} ${index}`) ? kept[name][index] ?? value : value)];
  });

  const plain: ITextDraw = { ...toSheetTextDraw(said.id, said.name, Object.fromEntries(values)), group: said.group };
  const colored = [...COLOR_FIELDS].reduce((next, [property, field]) => withNamedColor(next, field, (held.has(`${property} 0`) ? before : said).named?.[field]), plain);
  const textdraw = [...SETTING_FIELDS].reduce((next, [property, field]) => withTextDrawSetting(next, field, (held.has(`${property} 0`) ? before : said).settings?.[field]), colored);

  return isSameTextDraw(textdraw, before) ? before : textdraw;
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
 * and a text that does not name the document leaves the name it has. The palettes are those of the text, under the ids the document has them by.
 * What followed a color the text defines no longer is free, and has the color it had, though its line may still say the name.
 * A prefab has the settings of the text that something takes, and nothing else has any.
 *
 * @param reading - What the text says
 * @param name - What the document is called unless the text names it
 * @param before - What the text said before and the document it made then, or null when there was none
 * @param known - The palettes the document has so far, which are those of the document before unless given
 * @param pairing - What is known of how the text came to say its palettes and settings, and whether the document is a prefab
 * @returns The document, and for each of its TextDraws the place it had before, or -1 for one that is new
 */
export function toDocument(
  reading: ISheetReading,
  name: string,
  before: TNullable<ISheetSaid> = null,
  known: ReadonlyArray<IPalette> = before?.document.palettes ?? [],
  pairing: IPairing = {},
): readonly [document: IDocument, pairs: ReadonlyArray<number>] {
  const pairs = before === null ? reading.rules.map(() => -1) : pairRules(before.reading.rules, reading.rules);
  const paired = pairPalettes(reading.palettes, known, pairing);
  const own = paired.filter(isDefined);
  const palettes = own.length === known.length && own.every((palette, index) => palette === known[index]) ? known : own;
  const link = createLink(reading.palettes, paired);

  const textdraws = reading.textdraws.map((said, index) => {
    const place = pairs[index] ?? -1;
    const rule = reading.rules[index];
    const [textdraw, was, old] = [before?.document.textdraws[place], before?.reading.textdraws[place], before?.reading.rules[place]];

    if (textdraw === undefined || rule === undefined || old === undefined) {
      return link.toDocument(said);
    }

    // Other palettes than those of the document before have other ids, though the text says the same names.
    const held = was === said && isSameUnsaid(rule, old) && (said.named === undefined || known === before?.document.palettes) ? textdraw : holdUnsaid(link.toDocument(said), textdraw, rule.unsaid);

    return rule.isLoose === true && isInUnread(reading, rule) ? holdPart(held, textdraw) : held;
  });

  const document = createDocument({ name: reading.name ?? name, textdraws, groups: toGroups(reading, before?.document.groups, link) });
  const next = { ...document, palettes };
  const colored = before === null ? next : settleColors(before.document, next);

  return [putSettings(reading, colored, before, link.toDocument, pairing.isPrefab === true, pairing.isTypedOver !== false), pairs];
}

/**
 * @description
 * Put the palettes a text has into a document that has none, as one that was kept by an editor that knew nothing of palettes does while its text still says them.
 * The TextDraws have to be those of the text, in its order. A color follows what its rule says as long as it is the number that comes to:
 * what was changed there meanwhile is free.
 *
 * @param document - The document
 * @param reading - What the text says
 * @returns The document with the palettes, or null when it has some, the text has none, or the two do not go together
 */
export function adoptPalettes(document: IDocument, reading: ISheetReading): TNullable<IDocument> {
  const isFor = reading.textdraws.length === document.textdraws.length && reading.textdraws.every(({ id }, index) => id === document.textdraws[index]?.id);

  if (document.palettes.length > 0 || reading.palettes.length === 0 || !isFor) {
    return null;
  }

  const paired = pairPalettes(reading.palettes, []);
  const palettes = paired.filter(isDefined);
  const link = createLink(reading.palettes, paired);

  const textdraws = document.textdraws.map((textdraw, index) => {
    const { named } = link.toDocument(reading.textdraws[index] ?? textdraw);

    return [...COLOR_FIELDS.values()].reduce((next, field) => {
      const followed = named?.[field];

      return followed !== undefined && getNamedColor(palettes, followed) === textdraw[field] ? withNamedColor(next, field, followed) : next;
    }, textdraw);
  });

  return { ...document, palettes, textdraws };
}

/**
 * @description
 * Check if a text says a document: it names it so, or not at all, has its palettes, and has a rule for each of its TextDraws, in their order and in their groups,
 * that says every value of it, or writes one that cannot be read, and none that it is a part of a prefab where it is a part of nothing.
 * Settings are held against it where the document has any: elsewhere they are named values.
 *
 * @param reading - What the text says
 * @param document - The document
 * @returns True if the text is one of the document, false otherwise
 */
export function isSaid(reading: ISheetReading, document: IDocument): boolean {
  const link = createLink(reading.palettes, matchPalettes(reading.palettes, document.palettes));
  const { settings } = document;
  const groups = toGroups(reading, document.groups, link);
  const said = settings === undefined ? omitSettings({ ...document, groups, textdraws: [...reading.textdraws] }) : { groups, textdraws: reading.textdraws };

  return (reading.name === null || reading.name === document.name)
    && reading.textdraws.length === document.textdraws.length
    && isSaidPalettes(reading.palettes, document.palettes)
    && isSaidSettings(reading, settings?.map(setting => linkSetting(setting, link.toText)) ?? [])
    && isSameGroups(said.groups, document.groups)
    && !reading.rules.some(rule => rule.isLoose === true)
    && said.textdraws.every((own, index) => {
      const textdraw = document.textdraws[index];

      return textdraw !== undefined && (own === textdraw || writtenFrom.get(own) === textdraw || holdUnsaid(link.toDocument(own), textdraw, reading.rules[index]?.unsaid ?? []) === textdraw);
    });
}
