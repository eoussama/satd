import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IPiece, ISetting, ISettingPlace, ISettingTaker, ISettingValue, ITextDraw, TColorField, TOwnField, TPieceSetting, TSettingField } from "@satd/model";

import type { ISettingEdit } from "../types/index.ts";

import { clampSetting, dropTakers, EMemberKind, EOwnField, EPieceValue, EScope, ESettingField, findSetting, getGiven, getSettingKind, getSettingLimits, isSameSettingValue, isSettingValue, listTakers, readHolders, toSettingId, toTakenSettings, withGiven, withNamedColor, withNamedSetting, withPieceSetting, withSettings, withTextDrawSetting } from "@satd/model";
import { withPieceValue } from "@satd/piece";



/*
 * How the settings of a prefab hold together with what takes them.
 *
 * In the prefab a setting is one value. Whoever changes something there has nothing to know of settings: a field, a tool, a palette or a line of the text changes a color,
 * and the document is looked at once that is done.
 *
 * - Where the setting itself was changed, everything that takes it has its value.
 * - Where something that took it before has another value, that is the setting's, and everything else that takes it has it as well. Of several that were given different ones
 *   in one step it is the topmost.
 * - What comes to take it, as by the button beside its field or as a duplicate, takes the value there is.
 * - A setting that nothing takes anymore is none.
 * - What takes one and is a part of a copy of another prefab, or of something ready-made, has that as its own there. It follows two things at once otherwise.
 */

/**
 * @description
 * What a document has under the ids of its TextDraws and of its groups
 */
type TMembers = (place: Pick<ISettingPlace, "id" | "kind">) => IGroup | ITextDraw | undefined;

/**
 * @description
 * Make what finds a TextDraw or a group of a document by its id
 *
 * @param document - The document
 * @returns Finds one
 */
function readMembers(document: Pick<IDocument, "groups" | "textdraws">): TMembers {
  const [textdraws, groups] = [new Map(document.textdraws.map(textdraw => [textdraw.id, textdraw])), new Map(document.groups.map(group => [group.id, group]))];

  return ({ id, kind }) => kind === EMemberKind.GROUP ? groups.get(id) : textdraws.get(id);
}

/**
 * @description
 * Name a place a setting can be taken at
 *
 * @param place - The place
 * @returns A text no other place of the document goes by
 */
function toKey(place: ISettingPlace): string {
  return JSON.stringify([place.kind, place.id, place.field]);
}

/**
 * @description
 * Give the text or a color of a TextDraw a value
 *
 * @param textdraw - The TextDraw
 * @param field - Which of them
 * @param given - The value, and what a color follows
 * @returns The TextDraw, which is the very one it was where it has that already
 */
function setTextDraw(textdraw: ITextDraw, field: TSettingField, given: ISettingValue): ITextDraw {
  const next = textdraw[field] === given.value ? textdraw : { ...textdraw, [field]: given.value };

  return field === ESettingField.TEXT ? next : withNamedColor(next, field as TColorField, given.named);
}

/**
 * @description
 * Set something ready-made to a value
 *
 * @param piece - What its group says
 * @param key - Which of its settings
 * @param given - The value, and what a color follows
 * @returns What its group says then, which is the very same where it is set to that already
 */
function setPiece(piece: IPiece, key: TPieceSetting, given: ISettingValue): IPiece {
  return withNamedSetting(piece.values[key] === given.value ? piece : { ...piece, values: withPieceValue(piece, key, given.value) }, key, given.named);
}

/**
 * @description
 * Change what takes settings in a document
 *
 * @param document - The document
 * @param takers - What takes them, those alone that are to be looked at
 * @param changes - Changes one of them
 * @param changes.toTextDraw - Changes a TextDraw, by the field that takes one
 * @param changes.toPiece - Changes what the group of something ready-made says, by what is set there
 * @returns The document, which is the very one it was where nothing changes
 */
function changeTakers(document: IDocument, takers: ReadonlyArray<ISettingTaker>, changes: {
  readonly toTextDraw: (textdraw: ITextDraw, field: TSettingField, taker: ISettingTaker) => ITextDraw;
  readonly toPiece: (piece: IPiece, key: TPieceSetting, taker: ISettingTaker) => IPiece;
}): IDocument {
  const listOf = (kind: ISettingTaker["kind"]): ReadonlyMap<string, Array<ISettingTaker>> => {
    const found = new Map<string, Array<ISettingTaker>>();

    takers.filter(taker => taker.kind === kind).forEach(taker => found.set(taker.id, [...found.get(taker.id) ?? [], taker]));

    return found;
  };
  const [inTextDraws, inGroups] = [listOf(EMemberKind.TEXTDRAW), listOf(EMemberKind.GROUP)];
  const textdraws = document.textdraws.map(textdraw => (inTextDraws.get(textdraw.id) ?? []).reduce((next, taker) => changes.toTextDraw(next, taker.field as TSettingField, taker), textdraw));
  const groups = document.groups.map((group) => {
    const piece = group.piece === undefined ? undefined : (inGroups.get(group.id) ?? []).reduce((next, taker) => changes.toPiece(next, taker.field as TPieceSetting, taker), group.piece);

    return piece === undefined || piece === group.piece ? group : { ...group, piece };
  });
  const isSame = <T>(first: ReadonlyArray<T>, second: ReadonlyArray<T>): boolean => first.every((value, index) => value === second[index]);
  const [isDrawn, isHeld] = [isSame(textdraws, document.textdraws), isSame(groups, document.groups)];

  return isDrawn && isHeld ? document : { ...document, textdraws: isDrawn ? document.textdraws : textdraws, groups: isHeld ? document.groups : groups };
}

/**
 * @description
 * Find the topmost of several things that take a setting: what is drawn over all others
 *
 * @param document - The document
 * @param takers - The things, at least one
 * @returns The topmost, of something ready-made by the topmost of its TextDraws
 */
function findTopmost(document: IDocument, takers: ReadonlyArray<ISettingTaker>): ISettingTaker | undefined {
  const [first, ...others] = takers;

  if (others.length === 0) {
    return first;
  }

  const holders = readHolders(document.groups);
  const toPlace = ({ id, kind }: ISettingTaker): number => {
    const index = document.textdraws.findLastIndex(textdraw => kind === EMemberKind.TEXTDRAW ? textdraw.id === id : holders.get(textdraw.group ?? "") === id);

    // What is made for each player is drawn over what is made for all.
    return document.textdraws[index]?.scope === EScope.PLAYER ? index + document.textdraws.length : index;
  };

  return takers.reduce((topmost, taker) => toPlace(taker) > toPlace(topmost) ? taker : topmost);
}

/**
 * @description
 * Bring what the document of a prefab says of what takes its settings to what can be: nothing takes one that is not there, or is of another kind than that.
 * What is a part of a copy of another prefab, or of something ready-made, and takes one has that as its own, and goes by it alone.
 * It comes before those are looked at, which would have it go by what they follow otherwise.
 *
 * @param document - The document
 * @returns The document, which is the very one it was where all of it is so
 */
export function claimSettings(document: IDocument): IDocument {
  const claimed = listTakers(document);

  if (claimed.length === 0) {
    return document;
  }

  const find = readMembers(document);
  const isTaking = (taker: ISettingTaker): boolean => {
    const [member, setting] = [find(taker), findSetting(document, taker.setting)];

    return member !== undefined && setting !== undefined && getSettingKind(member, taker.field) === setting.kind;
  };
  let isChanged = false;

  const held = dropTakers(document, taker => !isTaking(taker));
  const textdraws = held.textdraws.map((textdraw) => {
    const { own = [], part, settings = {} } = textdraw;
    const fields = new Set<TOwnField>(part === undefined ? [] : Object.keys(settings) as Array<TSettingField>);

    if (fields.size === 0 || own.filter(field => fields.has(field)).length === fields.size) {
      return textdraw;
    }

    isChanged = true;

    return { ...textdraw, own: Object.values(EOwnField).filter(field => own.includes(field) || fields.has(field)) };
  });

  return isChanged ? { ...held, textdraws } : held;
}

/**
 * @description
 * Bring the settings of the document of a prefab together with what takes them, once it was changed, whatever changed it
 *
 * @param before - The document before
 * @param after - The document after
 * @returns The document after with that, which is the very one it was where there is nothing to bring together
 */
export function settleSettings(before: IDocument, after: IDocument): IDocument {
  if (before === after || (before.settings === after.settings && before.textdraws === after.textdraws && before.groups === after.groups)) {
    return after;
  }

  const document = claimSettings(after);
  const takers = listTakers(document);

  if (document.settings === undefined && takers.length === 0) {
    return document;
  }

  const olds = new Map(listTakers(before).map(taker => [toKey(taker), taker]));

  const settings = toTakenSettings(document, takers).map((setting): ISetting => {
    const own = takers.filter(taker => taker.setting === setting.id);
    const was = findSetting(before, setting.id);
    const now: ISettingValue = { value: setting.value, named: setting.named };
    const isGiven = was === undefined || !isSameSettingValue(now, { value: was.value, named: was.named });
    const changed = isGiven ? [] : own.filter(taker => olds.get(toKey(taker))?.setting === setting.id && !isSameSettingValue(taker, now));
    const { named, value } = findTopmost(document, changed) ?? now;
    const held = setting.kind === EPieceValue.NUMBER ? clampSetting(Number(value), getSettingLimits(document, own)) : value;

    return isSameSettingValue(now, { value: held, named }) ? setting : toSetting(setting, { value: held, named });
  });

  const values = new Map(settings.map(({ id, named, value }) => [id, { value, named }]));
  const lacking = takers.filter((taker) => {
    const value = values.get(taker.setting);

    return value !== undefined && !isSameSettingValue(taker, value);
  });

  const filled = lacking.length === 0
    ? document
    : changeTakers(document, lacking, {
        toTextDraw: (textdraw, field, { setting }) => setTextDraw(textdraw, field, values.get(setting) ?? { value: textdraw[field], named: undefined }),
        toPiece: (piece, key, { setting }) => setPiece(piece, key, values.get(setting) ?? { value: piece.values[key] ?? "", named: undefined }),
      });
  const isSame = settings.length === document.settings?.length && settings.every((setting, index) => setting === document.settings?.[index]);

  return isSame ? filled : withSettings(filled, settings);
}

/**
 * @description
 * Give a setting another value
 *
 * @param setting - The setting
 * @param given - The value, and what a color follows
 * @returns The setting with it
 */
function toSetting(setting: ISetting, given: ISettingValue): ISetting {
  const { named: _named, ...rest } = setting;

  return { ...rest, value: given.value, ...given.named === undefined ? null : { named: given.named } };
}

/**
 * @description
 * Read what something has that can take a setting
 *
 * @param document - The document
 * @param place - Where
 * @returns The value and what it follows, or null where there is no such thing
 */
export function readSettingPlace(document: Pick<IDocument, "groups" | "textdraws">, place: ISettingPlace): TNullable<ISettingValue> {
  const member = readMembers(document)(place);
  const field = place.field;

  if (member === undefined || getSettingKind(member, field) === null) {
    return null;
  }

  return "font" in member
    ? { value: member[field as TSettingField], named: field === ESettingField.TEXT ? undefined : member.named?.[field as TColorField] }
    : { value: member.piece?.values[field as TPieceSetting] ?? "", named: member.piece?.named?.[field as TPieceSetting] };
}

/**
 * @description
 * Have some things in the document of a prefab take a setting of it, or none
 *
 * @param document - The document
 * @param places - Where
 * @param setting - The id of the setting, or undefined for none
 * @returns The document. What takes the setting from then on has its value once the document is settled, as settleSettings does it.
 */
export function takeSetting(document: IDocument, places: ReadonlyArray<ISettingPlace>, setting: string | undefined): IDocument {
  const takers = places.map(place => ({ ...place, setting: setting ?? "", value: "", named: undefined }));

  return changeTakers(document, takers, {
    toTextDraw: (textdraw, field) => withTextDrawSetting(textdraw, field, setting),
    toPiece: (piece, key) => withPieceSetting(piece, key, setting),
  });
}

/**
 * @description
 * Make a setting of something in the document of a prefab. It has the value that has, and where several things are to take it, the topmost of them counts.
 *
 * @param document - The document
 * @param places - What is to take it. What can take none of its kind is left as it is.
 * @param name - What it is called
 * @returns The document, and the id of the setting, or null where nothing can take it, which leaves the document as it was
 */
export function addSetting(document: IDocument, places: ReadonlyArray<ISettingPlace>, name: string): readonly [document: IDocument, setting: TNullable<string>] {
  const find = readMembers(document);
  const known = places.flatMap((place) => {
    const [member, value] = [find(place), readSettingPlace(document, place)];
    const kind = member === undefined ? null : getSettingKind(member, place.field);

    return kind === null || value === null ? [] : [{ ...place, ...value, setting: "", kindOf: kind }];
  });
  const topmost = findTopmost(document, known);
  const kind = known.find(place => place === topmost)?.kindOf;

  if (topmost === undefined || kind === undefined) {
    return [document, null];
  }

  const { settings = [] } = document;
  const id = toSettingId(name, settings.map(setting => setting.id));
  const { named, value } = topmost;
  const added: ISetting = { id, name, kind, value, ...named === undefined ? null : { named } };

  return [takeSetting(withSettings(document, [...settings, added]), known.filter(place => place.kindOf === kind), id), id];
}

/**
 * @description
 * Change a setting of the document of a prefab: what it is called, or its value, which everything that takes it has once the document is settled
 *
 * @param document - The document
 * @param id - The id of the setting
 * @param change - What is other about it
 * @returns The document, which is the very one it was where it has no such setting, or nothing about it is other
 */
export function changeSetting(document: IDocument, id: string, change: ISettingEdit): IDocument {
  const setting = findSetting(document, id);
  const { given, name = setting?.name ?? "" } = change;
  const value = given === undefined ? null : { value: given.value, named: given.named };

  if (setting === undefined || (name === setting.name && (value === null || isSameSettingValue(value, { value: setting.value, named: setting.named })))) {
    return document;
  }

  const next = { ...value === null ? setting : toSetting(setting, value), name };

  return withSettings(document, (document.settings ?? []).map(other => other === setting ? next : other));
}

/**
 * @description
 * Put a setting of the document of a prefab elsewhere among the others, in whose order they are offered
 *
 * @param document - The document
 * @param id - The id of the setting
 * @param offset - How many places it goes down, which is up for a negative number
 * @returns The document, which is the very one it was where it cannot go there
 */
export function moveSetting(document: IDocument, id: string, offset: number): IDocument {
  const { settings = [] } = document;
  const index = settings.findIndex(setting => setting.id === id);
  const setting = settings[index];

  return setting === undefined || settings[index + offset] === undefined || offset === 0
    ? document
    : withSettings(document, settings.toSpliced(index, 1).toSpliced(index + offset, 0, setting));
}

/**
 * @description
 * Take a setting out of the document of a prefab. What took it keeps what it has.
 *
 * @param document - The document
 * @param id - The id of the setting
 * @returns The document, which is the very one it was where it has no such setting
 */
export function removeSetting(document: IDocument, id: string): IDocument {
  const { settings = [] } = document;

  return findSetting(document, id) === undefined ? document : withSettings(dropTakers(document, ({ setting }) => setting === id), settings.filter(setting => setting.id !== id));
}

/**
 * @description
 * Leave everything out of a document that it says of settings, as where it is not that of a prefab. Everything keeps the value it has.
 *
 * @param document - The document
 * @returns The document, which is the very one it was where it says nothing of any
 */
export function dropSettings(document: IDocument): IDocument {
  return withSettings(dropTakers(document, () => true), []);
}

/**
 * @description
 * Bring what a copy was given to what its prefab has settings for: each number is kept within what it can be, and what is of another kind by now is left out.
 * What the prefab has no setting for stays and does nothing. Whoever takes one out of a prefab and brings it back, as with an undo, has taken nothing from its copies.
 *
 * @param copy - What the group of the copy says
 * @param document - The document of the prefab
 * @returns What it says then, in the order of the settings, with what does nothing after that
 */
export function keepGiven(copy: ICopy, document: IDocument): ICopy {
  const { named: _named, values, ...rest } = copy;

  if (values === undefined) {
    return copy;
  }

  const { settings = [] } = document;
  const takers = listTakers(document);
  const ids = new Set(settings.map(({ id }) => id));

  const kept = settings.reduce<ICopy>((next, { id, kind }) => {
    const own = getGiven(copy, id);

    return own === null || !isSettingValue(kind, own.value)
      ? next
      : withGiven(next, id, kind === EPieceValue.NUMBER ? { value: clampSetting(Number(own.value), getSettingLimits(document, takers.filter(({ setting }) => setting === id))), named: undefined } : own);
  }, rest);

  return Object.keys(values).filter(id => !ids.has(id)).reduce((next, id) => withGiven(next, id, getGiven(copy, id)), kept);
}
