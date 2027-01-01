import type { TNullable } from "@eoussama/core";

import type { TPieceSetting, TSettingField } from "../enums/index.ts";
import type { ICopy, IDocument, IGroup, INamedColor, IPiece, ISetting, ISettingLimits, ISettingTaker, ISettingValue, ITextDraw, TPieceValue, TSettingKind, TSettingLinks } from "../types/index.ts";

import { PIECE_SETTINGS } from "../consts/index.ts";
import { EMemberKind, EPieceValue, ESettingField } from "../enums/index.ts";
import { isSpriteFont } from "./font.helper.ts";
import { findFreeColorName, isSameNamed, toColorName } from "./palette.helper.ts";
import { findPieceSetting, isPieceSettingUsed } from "./piece.helper.ts";



/*
 * The settings of a prefab: what each copy of it can have its own of.
 *
 * The document of the prefab has each under a name, with one value, and whatever takes it says so by itself: a text or a color of a TextDraw, and what something
 * ready-made is set to. All of these have the value of the setting, always, so whatever draws, measures or exports the document has nothing to know of settings.
 * A setting that nothing takes is none.
 *
 * This file reads what takes what. What holds the two together as a document is changed is in @satd/prefab.
 */

/**
 * @description
 * What a setting goes by whose name has no letter in it that a word can have
 */
const NAMELESS = "setting";

/**
 * @description
 * What of a TextDraw can take a setting, in the order it is listed in
 */
const FIELDS: ReadonlyArray<TSettingField> = Object.values(ESettingField);

/**
 * @description
 * Make the id of a setting: the word its name gives, in small letters, which is what the text of a document calls it
 *
 * @param name - The name
 * @param taken - The ids the other settings of the document have
 * @returns The first that is free, as `text_color` for Text color
 */
export function toSettingId(name: string, taken: Iterable<string>): string {
  const word = /[a-z\d]/i.test(name.normalize("NFD")) ? toColorName(name).toLowerCase().replaceAll(/_{2,}/g, "_").replace(/_$/, "") : NAMELESS;

  return findFreeColorName(word, taken);
}

/**
 * @description
 * Tell what name the id of a setting says by itself
 *
 * @param id - The id
 * @returns The name, as Text color for `text_color`
 */
export function toSettingName(id: string): string {
  const name = id.replaceAll("_", " ").trim();

  return `${name.slice(0, 1).toUpperCase()}${name.slice(1)}`;
}

/**
 * @description
 * Find a setting of a document
 *
 * @param document - The document
 * @param id - The id of the setting
 * @returns The setting, or undefined when it has none of that id
 */
export function findSetting(document: Pick<IDocument, "settings">, id: string | undefined): ISetting | undefined {
  return id === undefined ? undefined : document.settings?.find(setting => setting.id === id);
}

/**
 * @description
 * Check if a setting can have a value. Of a number that is no more than that it is one: what it is kept within is told by what takes it.
 *
 * @param kind - What the setting is
 * @param value - The value, which can be anything
 * @returns True if it can, false otherwise
 */
export function isSettingValue(kind: TSettingKind, value: unknown): value is TPieceValue {
  switch (kind) {
    case EPieceValue.COLOR:
      return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xFFFFFFFF;

    case EPieceValue.NUMBER:
      return typeof value === "number" && Number.isFinite(value);

    case EPieceValue.TEXT:
      return typeof value === "string";
  }
}

/**
 * @description
 * Check if two values of settings are the same. Two colors that follow a color of a palette are where that is the same one.
 *
 * @param first - A value
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
export function isSameSettingValue(first: ISettingValue, second: ISettingValue): boolean {
  return Object.is(first.value, second.value) && isSameNamed(first.named, second.named);
}

/**
 * @description
 * Keep a number within what a setting is kept within
 *
 * @param value - The number
 * @param limits - What it is kept within
 * @returns The nearest that is
 */
export function clampSetting(value: number, limits: ISettingLimits): number {
  const { isWhole, max, min } = limits;

  return Math.min(Math.max(isWhole ? Math.round(value) : value, min), max);
}

/**
 * @description
 * Tell what kind of a setting something in a document takes, if it is there and can take one
 *
 * @param member - The TextDraw, or the group of something ready-made
 * @param field - The field of the one, or the setting of the other
 * @returns The kind, or null where it takes none: the text of a sprite names its picture, and what is one of a few values is no setting
 */
export function getSettingKind(member: IGroup | ITextDraw, field: string): TNullable<TSettingKind> {
  if (!("font" in member)) {
    const { piece } = member;
    const setting = piece === undefined ? null : findPieceSetting(piece.kind, field as TPieceSetting);

    return piece === undefined || setting === null || setting.kind === EPieceValue.CHOICE || !isPieceSettingUsed(piece.values, setting.key) ? null : setting.kind;
  }

  return field === ESettingField.TEXT
    ? isSpriteFont(member.font) ? null : EPieceValue.TEXT
    : FIELDS.includes(field as TSettingField) ? EPieceValue.COLOR : null;
}

/**
 * @description
 * List what takes a setting of its document
 *
 * @param document - The document
 * @returns Each, with the setting it says it takes and the value it has: the TextDraws in the order of the document, and then what is ready-made.
 * Whether there is such a setting is not looked at, nor whether it is of the kind that is taken there.
 */
export function listTakers(document: Pick<IDocument, "groups" | "textdraws">): Array<ISettingTaker> {
  const takers: Array<ISettingTaker> = [];

  for (const textdraw of document.textdraws) {
    for (const field of textdraw.settings === undefined ? [] : FIELDS) {
      const setting = textdraw.settings?.[field];

      if (setting !== undefined) {
        takers.push({ kind: EMemberKind.TEXTDRAW, id: textdraw.id, field, setting, value: textdraw[field], named: field === ESettingField.TEXT ? undefined : textdraw.named?.[field] });
      }
    }
  }

  for (const { id, piece } of document.groups) {
    for (const { key, initial } of piece?.settings === undefined ? [] : PIECE_SETTINGS[piece.kind]) {
      const setting = piece?.settings?.[key];

      if (setting !== undefined) {
        takers.push({ kind: EMemberKind.GROUP, id, field: key, setting, value: piece?.values[key] ?? initial, named: piece?.named?.[key] });
      }
    }
  }

  return takers;
}

/**
 * @description
 * Tell what a number of a prefab is kept within: what all that takes it can be
 *
 * @param document - The document of the prefab
 * @param takers - What takes the setting
 * @returns The limits. They are the widest there are for what nothing takes.
 */
export function getSettingLimits(document: Pick<IDocument, "groups">, takers: ReadonlyArray<ISettingTaker>): ISettingLimits {
  const kinds = new Map(takers.length === 0 ? [] : document.groups.flatMap(({ id, piece }) => piece === undefined ? [] : [[id, piece.kind]]));

  return takers.reduce<ISettingLimits>((limits, { field, id, kind }) => {
    const of = kind === EMemberKind.GROUP ? kinds.get(id) : undefined;
    const setting = of === undefined ? null : findPieceSetting(of, field as TPieceSetting);

    return setting?.kind === EPieceValue.NUMBER
      ? { min: Math.max(limits.min, setting.least), max: Math.min(limits.max, setting.most), isWhole: limits.isWhole || setting.isWhole }
      : limits;
  }, { min: -Infinity, max: Infinity, isWhole: false });
}

/**
 * @description
 * Say of something which setting one of its fields takes, or that it takes none
 *
 * @param links - What it says of all of them
 * @param field - The field
 * @param setting - The id of the setting, or undefined for none
 * @returns What it says then, or undefined where nothing of it takes any
 */
function withLink<T extends string>(links: TSettingLinks<T> | undefined, field: T, setting: string | undefined): TSettingLinks<T> | undefined {
  const { [field]: _before, ...others } = links ?? {} as TSettingLinks<T>;
  const next = { ...others, ...setting === undefined ? null : { [field]: setting } } as TSettingLinks<T>;

  return Object.keys(next).length === 0 ? undefined : next;
}

/**
 * @description
 * Have the text or a color of a TextDraw take a setting of its document, or none. Its value stays as it is until the two are brought together.
 *
 * @param textdraw - The TextDraw
 * @param field - Which of its fields
 * @param setting - The id of the setting, or undefined for none
 * @returns The TextDraw, which is the very one it was where it takes that already
 */
export function withTextDrawSetting(textdraw: ITextDraw, field: TSettingField, setting: string | undefined): ITextDraw {
  if (textdraw.settings?.[field] === setting) {
    return textdraw;
  }

  const { settings, ...free } = textdraw;
  const next = withLink(settings, field, setting);

  return { ...free, ...next === undefined ? null : { settings: next } };
}

/**
 * @description
 * Have what something ready-made is set to take a setting of its document, or none. Its value stays as it is until the two are brought together.
 *
 * @param piece - What its group says
 * @param key - Which of its settings. One it does not have changes nothing.
 * @param setting - The id of the setting of the document, or undefined for none
 * @returns The same with that, which is the very one it was where it takes that already
 */
export function withPieceSetting(piece: IPiece, key: TPieceSetting, setting: string | undefined): IPiece {
  if (piece.settings?.[key] === setting || findPieceSetting(piece.kind, key) === null) {
    return piece;
  }

  const { settings, ...free } = piece;
  const next = withLink(settings, key, setting);

  return { ...free, ...next === undefined ? null : { settings: next } };
}

/**
 * @description
 * Give a document other settings
 *
 * @param document - The document
 * @param settings - The settings
 * @returns The document with them, which says nothing of any where there are none, and is the very one it was where it has them already
 */
export function withSettings(document: IDocument, settings: ReadonlyArray<ISetting>): IDocument {
  if (settings === document.settings || (settings.length === 0 && document.settings === undefined)) {
    return document;
  }

  const { settings: _before, ...rest } = document;

  return settings.length === 0 ? rest : { ...rest, settings };
}

/**
 * @description
 * Let go of settings of a document in some of what takes them. What is let go of keeps the value it has.
 *
 * @param document - The document
 * @param isMeant - Tells of something that takes a setting whether it is to take none
 * @returns The document, which is the very one it was where nothing is let go of. The settings are all there still, those nothing takes anymore among them.
 */
export function dropTakers(document: IDocument, isMeant: (taker: ISettingTaker) => boolean): IDocument {
  const meant = new Map<string, Array<string>>();
  const toKey = ({ id, kind }: Pick<ISettingTaker, "id" | "kind">): string => JSON.stringify([kind, id]);

  for (const taker of listTakers(document)) {
    if (isMeant(taker)) {
      meant.set(toKey(taker), [...meant.get(toKey(taker)) ?? [], taker.field]);
    }
  }

  return meant.size === 0
    ? document
    : {
        ...document,
        textdraws: document.textdraws.map(textdraw => textdraw.settings === undefined
          ? textdraw
          : (meant.get(toKey({ kind: EMemberKind.TEXTDRAW, id: textdraw.id })) ?? []).reduce((next, field) => withTextDrawSetting(next, field as TSettingField, undefined), textdraw)),
        groups: document.groups.map((group) => {
          const fields = group.piece?.settings === undefined ? undefined : meant.get(toKey({ kind: EMemberKind.GROUP, id: group.id }));

          return group.piece === undefined || fields === undefined ? group : { ...group, piece: fields.reduce((next, field) => withPieceSetting(next, field as TPieceSetting, undefined), group.piece) };
        }),
      };
}

/**
 * @description
 * Say of the settings of a document what follows from what takes them: a number says what it is kept within, and one that nothing takes is none
 *
 * @param document - The document
 * @param takers - What takes them
 * @returns The settings, which are the very list there is where nothing is other
 */
export function toTakenSettings(document: Pick<IDocument, "groups" | "settings">, takers: ReadonlyArray<ISettingTaker>): ReadonlyArray<ISetting> {
  const { settings = [] } = document;

  const taken = settings.flatMap((setting) => {
    const own = takers.filter(taker => taker.setting === setting.id);

    if (own.length === 0 || setting.kind !== EPieceValue.NUMBER) {
      return own.length === 0 ? [] : [setting];
    }

    const { max, min } = getSettingLimits(document, own);

    return [setting.min === min && setting.max === max ? setting : { ...setting, min, max }];
  });

  return taken.length === settings.length && taken.every((setting, index) => setting === settings[index]) ? settings : taken;
}

/**
 * @description
 * Leave out of a document that was read what of its settings is not so: that something takes one that is not there, or is of another kind, or that it has another value.
 * What something has counts, so that nothing ever looks other than it was saved.
 *
 * @param document - The document
 * @returns The document, which is the very one it was where all of it is so
 */
export function dropLooseSettings(document: IDocument): IDocument {
  const { groups, settings, textdraws } = document;
  const known = new Map(settings?.map(setting => [setting.id, setting]));

  if (settings === undefined && listTakers(document).length === 0) {
    return document;
  }

  const members = new Map([...textdraws.map(textdraw => [JSON.stringify([EMemberKind.TEXTDRAW, textdraw.id]), textdraw] as const), ...groups.map(group => [JSON.stringify([EMemberKind.GROUP, group.id]), group] as const)]);

  const kept = dropTakers(document, (taker) => {
    const [setting, member] = [known.get(taker.setting), members.get(JSON.stringify([taker.kind, taker.id]))];

    return setting === undefined || member === undefined || getSettingKind(member, taker.field) !== setting.kind || !isSameSettingValue(taker, { value: setting.value, named: setting.named });
  });

  return withSettings(kept, toTakenSettings(kept, listTakers(kept)));
}

/**
 * @description
 * Read what a copy of a prefab was given for a setting of that
 *
 * @param copy - What its group says
 * @param setting - The id of the setting
 * @returns What it was given, or null where it has it from the prefab
 */
export function getGiven(copy: Pick<ICopy, "named" | "values">, setting: string): TNullable<ISettingValue> {
  const { named, values } = copy;

  return values === undefined || !Object.hasOwn(values, setting) ? null : { value: values[setting] ?? "", named: named !== undefined && Object.hasOwn(named, setting) ? named[setting] : undefined };
}

/**
 * @description
 * Give a copy of a prefab its own value for a setting of that, or have it take the one of the prefab again
 *
 * @param copy - What its group says
 * @param setting - The id of the setting
 * @param given - What it is given, or null for what the prefab has
 * @returns What its group says then, which is the very same where it has that already
 */
export function withGiven(copy: ICopy, setting: string, given: TNullable<ISettingValue>): ICopy {
  const known = getGiven(copy, setting);

  if (known === given || (known !== null && given !== null && isSameSettingValue(known, given))) {
    return copy;
  }

  const { named = {}, values = {}, ...rest } = copy;
  const toOthers = <T>(all: Readonly<Record<string, T>>): Array<[string, T]> => Object.entries(all).filter(([key]) => key !== setting);
  const next = Object.fromEntries([...toOthers(values), ...given === null ? [] : [[setting, given.value] as const]]);
  const links = Object.fromEntries([...toOthers(named as Readonly<Record<string, INamedColor>>), ...given?.named === undefined ? [] : [[setting, given.named] as const]]);

  return {
    ...rest,
    ...Object.keys(next).length === 0 ? null : { values: next },
    ...Object.keys(links).length === 0 ? null : { named: links },
  };
}
