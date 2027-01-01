import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey, ISetting, ISettingPlace, ITextDraw, TPieceSetting, TSettingField, TSettingKind } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { ISettingTarget } from "../types/setting-target.type.ts";

import { EMemberKind, EPieceValue, ESettingField, findSetting, getSettingKind, isPreviewFont, isSpriteFont, listTakers } from "@satd/model";
import { readPartSettings } from "@satd/piece";
import { addSetting, changeSetting, isPiece, moveSetting, removeSetting, settleSettings, takeSetting } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { findFreeGroupName } from "../group/name.helper.ts";
import { selectUnits } from "../group/unit.helper.ts";
import { findPieceAround } from "../piece/read.helper.ts";
import { getSettingNumber } from "./target.helper.ts";



/*
 * The settings of a prefab on its own tab: what there is, what takes it, and what is done with it. Each of these is one step of the prefab.
 */

/**
 * @description
 * Check if what is changed in the project that is on can be a setting: it is a prefab
 *
 * @returns True if it is, false otherwise
 */
export function hasSettings(): boolean {
  return useProjectStore.getState().prefab !== null;
}

/**
 * @description
 * Tell where a text or a color of TextDraws takes a setting. What a part of something ready-made has from what that is set to is set there, and is one place
 * for however many parts there are of it. What was changed by hand on a part is the part's own.
 *
 * @param document - The document
 * @param textdraws - The TextDraws
 * @param field - Which of their fields
 * @returns The places, each once, without those that can take none
 */
export function listPlaces(document: IDocument, textdraws: ReadonlyArray<ITextDraw>, field: TSettingField): ReadonlyArray<ISettingPlace> {
  const settings = new Map<string, ReturnType<typeof readPartSettings>>();
  const places = new Map<string, ISettingPlace>();

  for (const textdraw of textdraws) {
    const { id, own = [], part = "" } = textdraw;
    const around = own.includes(field) ? null : findPieceAround(document, textdraw);
    const known = around === null ? undefined : settings.get(around.id) ?? readPartSettings(around.piece);

    if (around !== null && known !== undefined) {
      settings.set(around.id, known);
    }

    const key = known?.get(part)?.[field];
    const place: ISettingPlace = around === null || key === undefined ? { kind: EMemberKind.TEXTDRAW, id, field } : { kind: EMemberKind.GROUP, id: around.id, field: key };

    if (getSettingKind(around !== null && key !== undefined ? around : textdraw, place.field) !== null) {
      places.set(JSON.stringify([place.kind, place.id, place.field]), place);
    }
  }

  return [...places.values()];
}

/**
 * @description
 * Tell where something that is set on what is ready-made takes a setting
 *
 * @param pieces - The groups of what is selected
 * @param key - What is set there
 * @returns The places, without those that can take none, as what is one of a few values cannot
 */
export function listPiecePlaces(pieces: ReadonlyArray<TPieceGroup>, key: TPieceSetting): ReadonlyArray<ISettingPlace> {
  return pieces.filter(group => getSettingKind(group, key) !== null).map(({ id }) => ({ kind: EMemberKind.GROUP, id, field: key }));
}

/**
 * @description
 * Tell what a setting is called before anybody gave it a name: by what it is of
 *
 * @param document - The document
 * @param places - What is to take it, at least one
 * @returns The name, with a number behind it where there is one of that name
 */
export function nameSetting(document: IDocument, places: ReadonlyArray<ISettingPlace>): string {
  const [place] = places;
  const kind = document.groups.find(({ id }) => place?.kind === EMemberKind.GROUP && id === place.id)?.piece?.kind;
  const font = document.textdraws.find(({ id }) => place?.kind === EMemberKind.TEXTDRAW && id === place.id)?.font;
  const isPicture = font !== undefined && (isSpriteFont(font) || isPreviewFont(font));
  const names: Readonly<Record<string, string>> = {
    [ESettingField.TEXT]: "Text",
    [ESettingField.COLOR]: isPicture ? "Color" : "Text color",
    [ESettingField.BOX_COLOR]: "Box color",
    [ESettingField.BACKGROUND_COLOR]: isPicture ? "Background" : "Outline color",
  };
  const name = (kind === undefined ? names[place?.field ?? ""] : PIECE_FIELDS[kind].find(({ setting }) => setting.key === place?.field)?.title) ?? "Color";

  return findFreeSettingName(document, name);
}

/**
 * @description
 * Find a name for a setting that no other of the prefab has
 *
 * @param document - The document
 * @param name - The name
 * @param own - The id of the setting that is to have it, which can keep its own, or nothing for one that is new
 * @returns The name itself, or with the next number that is free
 */
function findFreeSettingName(document: IDocument, name: string, own?: string): string {
  const taken = new Set((document.settings ?? []).filter(({ id }) => id !== own).map(setting => setting.name));

  return taken.has(name) ? findFreeGroupName(taken, name) : name;
}

/**
 * @description
 * Read which setting some things take
 *
 * @param document - The document
 * @param places - Where they take one
 * @returns The setting, or null unless all of them take the same
 */
export function readTaken(document: IDocument, places: ReadonlyArray<ISettingPlace>): TNullable<ISetting> {
  const taken = new Map(listTakers(document).map(({ field, id, kind, setting }) => [JSON.stringify([kind, id, field]), setting]));
  const [first, ...others] = new Set(places.map(({ field, id, kind }) => taken.get(JSON.stringify([kind, id, field]))));

  return others.length > 0 ? null : findSetting(document, first) ?? null;
}

/**
 * @description
 * Count how many things in a prefab take a setting
 *
 * @param document - The document
 * @param setting - The id of the setting
 * @returns How many, as "Used in 3 places"
 */
export function describeTakers(document: IDocument, setting: string): string {
  const count = listTakers(document).filter(taker => taker.setting === setting).length;

  return count === 1 ? "Used in 1 place" : `Used in ${count} places`;
}

/**
 * @description
 * List the settings of a prefab that something could take in place of the one it takes
 *
 * @param document - The document
 * @param kind - What it is
 * @param taken - The one it takes, or null for none
 * @returns The others of that kind
 */
export function listOthers(document: IDocument, kind: TSettingKind, taken: TNullable<ISetting>): ReadonlyArray<ISetting> {
  return (document.settings ?? []).filter(setting => setting.kind === kind && setting !== taken);
}

/**
 * @description
 * Make a setting of something, which has the value it has
 *
 * @param places - What takes it
 * @param name - What it is called. With nothing in it that is no name, and nothing is made.
 * @returns Whether one was made
 */
export function addSettingOn(places: ReadonlyArray<ISettingPlace>, name: string): boolean {
  const { change, history } = useDocumentStore.getState();
  const { state } = history.present;
  const free = findFreeSettingName(state, name.trim());
  const [document, id] = name.trim() === "" ? [state, null] : addSetting(state, places, free);

  if (id !== null) {
    change(`Add ${free}`, () => document);
  }

  return id !== null;
}

/**
 * @description
 * Have something take a setting there is, and its value with that
 *
 * @param places - What is to take it
 * @param setting - The setting
 */
export function takeSettingOn(places: ReadonlyArray<ISettingPlace>, setting: ISetting): void {
  useDocumentStore.getState().change(`Take ${setting.name}`, document => takeSetting(document, places, setting.id));
}

/**
 * @description
 * Have something let go of the setting it takes, and keep what it has
 *
 * @param places - What is to take none
 * @param setting - The setting
 */
export function letGoOn(places: ReadonlyArray<ISettingPlace>, setting: ISetting): void {
  useDocumentStore.getState().change(`Let go of ${setting.name}`, document => takeSetting(document, places, undefined));
}

/**
 * @description
 * Give a setting another name. With nothing in it that is none, and the setting keeps the one it has. One of a name that is taken has a number behind it.
 *
 * @param setting - The setting
 * @param name - The name
 */
export function renameSetting(setting: ISetting, name: string): void {
  const { change, history } = useDocumentStore.getState();
  const typed = name.trim();

  if (typed !== "" && typed !== setting.name) {
    const free = findFreeSettingName(history.present.state, typed, setting.id);

    change(`Rename ${setting.name}`, document => changeSetting(document, setting.id, { name: free }));
  }
}

/**
 * @description
 * Move a setting up or down among the others, in whose order copies show them
 *
 * @param setting - The setting
 * @param offset - How many places down, which is up for a negative number
 */
export function shiftSetting(setting: ISetting, offset: number): void {
  useDocumentStore.getState().change(`Move ${setting.name}`, document => moveSetting(document, setting.id, offset));
}

/**
 * @description
 * Take a setting out. What took it keeps what it has, and so do the copies that follow: each has what the prefab has.
 *
 * @param setting - The setting
 */
export function dropSetting(setting: ISetting): void {
  useDocumentStore.getState().change(`Remove ${setting.name}`, document => removeSetting(document, setting.id));
}

/**
 * @description
 * Select everything that takes a setting: the TextDraws, and what is ready-made as one
 *
 * @param setting - The setting
 */
export function selectTakers(setting: ISetting): void {
  const takers = listTakers(useDocumentStore.getState().history.present.state).filter(taker => taker.setting === setting.id);

  selectUnits([...new Map(takers.map(({ id, kind }): [string, IMemberKey] => [JSON.stringify([kind, id]), { kind, id }])).values()]);
}

/**
 * @description
 * List the settings of the prefab that is on its tab as they are changed there
 *
 * @param document - The document
 * @returns Each, in the order they are offered
 */
export function listOwnTargets(document: IDocument): ReadonlyArray<ISettingTarget> {
  const takers = listTakers(document);

  return (document.settings ?? []).map(setting => ({
    setting,
    value: setting.value,
    named: setting.named ?? null,
    number: getSettingNumber(document, setting, takers),
    isGiven: false,
    edit: toGiven => now => changeSetting(now, setting.id, { given: toGiven({ value: findSetting(now, setting.id)?.value ?? setting.value, named: findSetting(now, setting.id)?.named }) }),
  }));
}

/**
 * @description
 * Give a prefab that is made of one thing that is ready-made and nothing else what is set on that as its settings, under the names that has: all of it a copy can have its own of.
 * They are there from the start, since a prefab of a button is one to be written on.
 *
 * @param document - The document of the prefab
 * @returns The document with them, which is the very one it was for a prefab of anything else
 */
export function offerPiece(document: IDocument): IDocument {
  const [group, ...others] = document.groups.filter(other => other.group === null);
  const isAlone = group !== undefined && others.length === 0 && isPiece(group) && document.textdraws.every(textdraw => textdraw.group !== null);

  return !isAlone
    ? document
    : PIECE_FIELDS[group.piece.kind].filter(({ setting }) => setting.kind !== EPieceValue.CHOICE).reduce((next, { setting, title }) => {
        const [added, id] = addSetting(next, listPiecePlaces([group], setting.key), title);

        return id === null ? next : settleSettings(next, added);
      }, document);
}
