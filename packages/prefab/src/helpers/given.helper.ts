import type { ICopy, IDocument, ISetting, ITextDraw, TOwnField, TSettingField } from "@satd/model";

import type { IFollowing } from "../types/index.ts";
import type { TPair } from "./compare.helper.ts";

import { EMemberKind, EOwnField, ESettingField, getGiven, isSameNamed, isSettingValue, listTakers, readHolders, withGiven } from "@satd/model";
import { readPartSettings } from "@satd/piece";

import { isSameField } from "./field.helper.ts";
import { settlePieces } from "./piece.helper.ts";
import { settleSettings } from "./setting.helper.ts";



/*
 * What a copy of a prefab was given for the settings of that.
 *
 * A copy follows the prefab as its settings make it: the document of the prefab as it would be with the values of the copy, with what is ready-made in it laid out anew.
 * All else about following is as it is for a copy that was given nothing.
 */

/**
 * @description
 * How many of the documents a prefab comes to with other values are kept: those of the copies there are, and not each a color went through as it was dragged
 */
const KEPT = 64;

/**
 * @description
 * What the document of a prefab comes to with what copies were given, by what that is. A document is never changed in place.
 */
const given = new WeakMap<IDocument, Map<string, IDocument>>();

/**
 * @description
 * Which settings the parts of a prefab take, by their ids and by the field
 */
export type TPartTakers = ReadonlyMap<string, Readonly<Partial<Record<TOwnField, string>>>>;

/**
 * @description
 * What takes settings in the document of a prefab, which every change of a copy asks for
 */
const takersOf = new WeakMap<IDocument, TPartTakers>();

/**
 * @description
 * Name what comes into the document of a prefab by what it is called, with a number behind it where that is taken
 *
 * @param document - The document
 * @returns What it has to say
 */
function nameByNumber(document: IDocument): Pick<IFollowing, "nameGroup" | "nameTextDraw"> {
  const give = (taken: Set<string>) => (name: string) => {
    let free = name;

    for (let count = 2; taken.has(free); count++) {
      free = `${name}_${count}`;
    }

    taken.add(free);

    return { id: free, name: free };
  };

  return { nameTextDraw: give(new Set(document.textdraws.flatMap(({ id, name }) => [id, name]))), nameGroup: give(new Set(document.groups.flatMap(({ id, name }) => [id, name]))) };
}

/**
 * @description
 * Tell what the document of a prefab has to say to what comes into it
 *
 * @param following - What the document a copy is in has to say
 * @param document - The document of the prefab
 * @returns The same for that one
 */
export function toFollowingWithin(following: Pick<IFollowing, "nameWithin" | "scale" | "toPrefab">, document: IDocument): IFollowing {
  const { nameWithin = nameByNumber, scale, toPrefab } = following;

  return { ...nameWithin(document), nameWithin, ...scale === undefined ? null : { scale }, ...toPrefab === undefined ? null : { toPrefab } };
}

/**
 * @description
 * Give a prefab the values a copy has for its settings. What it was given for one the prefab no longer has, or that is of another kind by now, is none.
 *
 * @param document - The document of the prefab
 * @param copy - What the group of the copy says
 * @param following - What gives names to the parts that come in
 * @returns The document as it is with them, which is the very one it was for a copy that was given nothing
 */
export function giveValues(document: IDocument, copy: Pick<ICopy, "named" | "values">, following: Pick<IFollowing, "nameWithin">): IDocument {
  const { settings } = document;

  if (settings === undefined || copy.values === undefined) {
    return document;
  }

  const known = given.get(document) ?? new Map<string, IDocument>();
  const key = JSON.stringify(settings.map(({ id }) => getGiven(copy, id)));
  const found = known.get(key);

  if (found !== undefined) {
    return found;
  }

  const changed = settings.map((setting): ISetting => {
    const own = getGiven(copy, setting.id);
    const { named: _named, ...rest } = setting;

    return own === null || !isSettingValue(setting.kind, own.value) ? setting : { ...rest, value: own.value, ...own.named === undefined ? null : { named: own.named } };
  });
  const set = settleSettings(document, { ...document, settings: changed });
  const laid = settlePieces(document, set, { toNames: () => toFollowingWithin(following, set) });

  // The oldest goes first.
  known.forEach((_, old) => known.size >= KEPT && known.delete(old));
  known.set(key, laid);
  given.set(document, known);

  return laid;
}

/**
 * @description
 * Tell which settings the text and the colors of the TextDraws of a prefab take: by themselves, or by what is ready-made that they are parts of
 *
 * @param document - The document of the prefab
 * @returns The ids of the settings, by the id of each TextDraw that takes any and by the field
 */
export function readPartTakers(document: IDocument): TPartTakers {
  const known = takersOf.get(document);

  if (known !== undefined) {
    return known;
  }

  const found = new Map<string, Partial<Record<TOwnField, string>>>();
  const note = (id: string, field: TOwnField, setting: string): void => void found.set(id, { ...found.get(id), [field]: setting });
  const takers = document.settings === undefined ? [] : listTakers(document);
  const pieces = new Set(takers.flatMap(({ id, kind }) => kind === EMemberKind.GROUP ? [id] : []));

  takers.forEach(({ field, id, kind, setting }) => kind === EMemberKind.TEXTDRAW && note(id, field as TSettingField, setting));

  if (pieces.size > 0) {
    const holders = readHolders(document.groups);
    const laid = new Map(document.groups.flatMap(({ id, piece }) => piece === undefined || !pieces.has(id) ? [] : [[id, { piece, parts: readPartSettings(piece) }] as const]));

    for (const { group, id, own = [], part } of document.textdraws) {
      const holder = part === undefined ? undefined : laid.get(holders.get(group ?? "") ?? "");

      for (const [field, key] of Object.entries(holder?.parts.get(part ?? "") ?? {}) as Array<[TOwnField, keyof NonNullable<NonNullable<typeof holder>["piece"]["settings"]>]>) {
        const setting = holder?.piece.settings?.[key];

        // What was changed by hand on a part in the prefab goes by no setting there either.
        if (setting !== undefined && !own.includes(field)) {
          note(id, field, setting);
        }
      }
    }
  }

  takersOf.set(document, found);

  return found;
}

/**
 * @description
 * Take what all that takes a setting was given together on a copy as what the copy has for that setting, as the one text that takes its name when another word is typed there
 *
 * @param copy - What the group of the copy says
 * @param changed - What was changed on each of its TextDraws, by the part it is
 * @param pairs - Its TextDraws, as they were and as they are
 * @param document - The document of its prefab, with what the copy was given
 * @returns What its group says then, and what is left of the changes, which is by hand
 */
export function takeGiven(copy: ICopy, changed: ReadonlyMap<string, ReadonlyArray<TOwnField>>, pairs: ReadonlyArray<TPair>, document: IDocument): readonly [copy: ICopy, byHand: ReadonlyMap<string, ReadonlyArray<TOwnField>>] {
  const takers = readPartTakers(document);
  const fields: ReadonlyArray<TOwnField> = [EOwnField.TEXT, EOwnField.COLOR, EOwnField.BOX_COLOR, EOwnField.BACKGROUND_COLOR];
  const taken = new Set<string>();

  if (takers.size === 0 || ![...changed.values()].some(given => given.some(field => fields.includes(field)))) {
    return [copy, changed];
  }

  const own = pairs.flatMap(([, textdraw]) => fields.flatMap((field) => {
    const { part = "" } = textdraw;
    const setting = takers.get(part)?.[field];

    // One that has something of its own there already has no say in it.
    return setting === undefined || textdraw.own?.includes(field) === true ? [] : [{ setting, part, field: field as TSettingField, textdraw }];
  }));

  const next = (document.settings ?? []).reduce((said, { id }) => {
    const all = own.filter(({ setting }) => setting === id);
    const [first] = all;

    if (first === undefined || !all.every(({ field, part, textdraw }) => changed.get(part)?.includes(field) === true && isSameTaken(first, { field, textdraw }))) {
      return said;
    }

    taken.add(id);

    return withGiven(said, id, { value: first.textdraw[first.field], named: first.field === ESettingField.TEXT ? undefined : first.textdraw.named?.[first.field] });
  }, copy);

  const byHand = Array.from(changed, ([part, given]) => [part, given.filter((field) => {
    const setting = takers.get(part)?.[field];

    return setting === undefined || !taken.has(setting);
  })] as const);

  return [next, new Map(byHand.filter(([, given]) => given.length > 0))];
}

/**
 * @description
 * Check if two things that take a setting have the same, though the one may have it as its text color and the other as the color of its box
 *
 * @param first - The one
 * @param first.field - Its field
 * @param first.textdraw - The TextDraw it is of
 * @param second - The other
 * @param second.field - Its field
 * @param second.textdraw - The TextDraw it is of
 * @returns True if they have, false otherwise
 */
function isSameTaken(first: { readonly field: TSettingField; readonly textdraw: ITextDraw }, second: { readonly field: TSettingField; readonly textdraw: ITextDraw }): boolean {
  const toColored = ({ field, textdraw }: typeof first): ITextDraw => field === ESettingField.TEXT || field === ESettingField.COLOR
    ? textdraw
    : { ...textdraw, color: textdraw[field], named: textdraw.named?.[field] === undefined ? {} : { color: textdraw.named[field] } };
  const field = first.field === ESettingField.TEXT ? EOwnField.TEXT : EOwnField.COLOR;

  return isSameField(toColored(first), toColored(second), field);
}

/**
 * @description
 * Check if two copies were given the same for the settings of their prefab
 *
 * @param first - What the group of the one says
 * @param second - What that of the other says
 * @returns True if they were, false otherwise
 */
export function isSameGiven(first: ICopy, second: ICopy): boolean {
  const keys = Object.keys({ ...first.values, ...second.values });

  return (first.values === second.values && first.named === second.named) || keys.every(key => first.values?.[key] === second.values?.[key] && isSameNamed(first.named?.[key], second.named?.[key]));
}
