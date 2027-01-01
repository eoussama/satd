import type { TNullable } from "@eoussama/core";
import type { ISheetSetting, TSheetColorTeller } from "@satd/dsl";
import type { IDocument, IGroup, ISetting, ITextDraw } from "@satd/model";

import type { ISheetReading, ISheetSaid } from "../types/sheet.type.ts";
import type { ISheetLink } from "./palettes.helper.ts";

import { isSameSheetSetting, printSheet } from "@satd/dsl";
import { createDocument, EPieceValue, findSetting } from "@satd/model";
import { settleSettings } from "@satd/prefab";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { linkSetting, pairNames } from "./palettes.helper.ts";



/*
 * The settings of the text and the settings of the document, which are the same ones in the text of a prefab.
 *
 * The name of one in the text is its id (docs/dsl.md, "Settings of a prefab"), which its copies in every project go by. So one whose name is typed over
 * keeps the id it had and is called otherwise, and the text is written with both then. In a project that is no prefab the block is one of named values,
 * and the document knows nothing of it. Nor does it of one that nothing takes, as while it is typed: that is for the text alone.
 */

/**
 * @description
 * List the definitions of the settings of a text that count: of two of one name the later, unless that cannot be read
 *
 * @param reading - What the text says
 * @returns Each setting once, in the order of those definitions
 */
function listDefined(reading: Pick<ISheetReading, "settings">): ReadonlyArray<ISheetSetting> {
  const found = new Map<string, ISheetSetting>();

  for (const definition of reading.settings.flatMap(({ definitions }) => definitions)) {
    if (definition.setting !== null || found.get(definition.name)?.setting == null) {
      found.delete(definition.name);
      found.set(definition.name, definition);
    }
  }

  return [...found.values()];
}

/**
 * @description
 * Take a link to a setting along to another id, wherever something has one
 *
 * @param links - Which setting each takes
 * @param ids - The ids, by those there were
 * @returns The links
 */
function renameLinks<T extends Readonly<Partial<Record<string, string>>>>(links: T, ids: ReadonlyMap<string, string>): T {
  return Object.fromEntries(Object.entries(links).map(([field, setting]) => [field, ids.get(setting ?? "") ?? setting])) as T;
}

/**
 * @description
 * Have a document of a text have no settings, as one that is no prefab has none: what would take one has its value, and that is all
 *
 * @param document - The document
 * @returns The document, which is the very one it was where nothing takes any
 */
export function omitSettings(document: IDocument): IDocument {
  const omit = <T extends object>(thing: T & { readonly settings?: unknown }): T => {
    const { settings: _settings, ...rest } = thing;

    return rest as T;
  };

  const isFree = document.settings === undefined && document.textdraws.every(({ settings }) => settings === undefined) && document.groups.every(({ piece }) => piece?.settings === undefined);

  return isFree
    ? document
    : {
        ...omit(document),
        textdraws: document.textdraws.map((textdraw): ITextDraw => textdraw.settings === undefined ? textdraw : omit(textdraw)),
        groups: document.groups.map((group): IGroup => group.piece?.settings === undefined ? group : { ...group, piece: omit(group.piece) }),
      };
}

/**
 * @description
 * Put the settings a text says into the document it makes
 *
 * @param reading - What the text says
 * @param document - The document, with what takes each by the names the text has for them
 * @param before - What the text said before and the document it made then, or null when there was none
 * @param bring - What brings what follows a color of a palette from the text to the document
 * @param isPrefab - Whether the document is a prefab. It has no settings otherwise.
 * @param isTypedOver - Whether a name that stands where another one stood was typed over that
 * @returns The document with the settings something takes, and everything that takes one with its value
 */
export function putSettings(reading: ISheetReading, document: IDocument, before: TNullable<ISheetSaid>, bring: ISheetLink["toDocument"], isPrefab: boolean, isTypedOver: boolean): IDocument {
  if (!isPrefab) {
    return omitSettings(document);
  }

  if (reading.settings.length === 0 && before?.document.settings === undefined) {
    return omitSettings(document);
  }

  const defined = listDefined(reading);
  const names = defined.map(({ name }) => name.slice(1));
  const there = before === null ? [] : listDefined(before.reading).map(({ name }) => name.slice(1)).filter(id => findSetting(before.document, id) !== undefined);
  const pairs = pairNames(there, names, () => isTypedOver);
  const ids = new Map(names.flatMap((name, index) => {
    const known = there[pairs[index] ?? -1];

    return known === undefined || known === name ? [] : [[name, known] as const];
  }));

  const settings = defined.flatMap(({ name, setting }): Array<ISetting> => {
    const id = ids.get(name.slice(1)) ?? name.slice(1);
    const known = before === null ? undefined : findSetting(before.document, id);
    const said = setting === null ? known : { ...linkSetting(setting, bring), id };

    return said === undefined ? [] : [known !== undefined && isSameSheetSetting(known, said) ? known : said];
  });

  const named = ids.size === 0
    ? document
    : {
        ...document,
        textdraws: document.textdraws.map((textdraw): ITextDraw => textdraw.settings === undefined ? textdraw : { ...textdraw, settings: renameLinks(textdraw.settings, ids) }),
        groups: document.groups.map((group): IGroup => group.piece?.settings === undefined ? group : { ...group, piece: { ...group.piece, settings: renameLinks(group.piece.settings, ids) } }),
      };
  const known = before?.document.settings;
  const isSame = known !== undefined && settings.length === known.length && settings.every((setting, index) => setting === known[index]);
  const { settings: _settings, ...rest } = named;

  return settleSettings(before?.document ?? createDocument({ name: "" }), settings.length === 0 ? rest : { ...rest, settings: isSame ? known : settings });
}

/**
 * @description
 * Check if a text has the settings of a document: each under its id, with the same value and the same limits, in the same order.
 * One that cannot be read is not held against it, nor is one the document does not have, which nothing takes.
 *
 * @param reading - What the text says
 * @param settings - The settings of the document, in the terms of the text
 * @returns True if it does, false otherwise
 */
export function isSaidSettings(reading: Pick<ISheetReading, "settings">, settings: ReadonlyArray<ISetting>): boolean {
  if (settings.length === 0) {
    return true;
  }

  const ids = new Map(settings.map(setting => [`$${setting.id}`, setting]));
  const said = listDefined(reading).filter(({ name }) => ids.has(name));

  return said.length === settings.length && said.every(({ name, setting }, index) => name === `$${settings[index]?.id}` && (setting === null || isSameSheetSetting(setting, settings[index])));
}

/**
 * @description
 * Tell whether a setting of a prefab of this browser is a color, for what a copy was given for it to be written as one
 *
 * @param prefab - The id of the prefab
 * @param setting - The id of the setting
 * @returns Whether it is, or null where the browser does not have the prefab, or the prefab not that setting
 */
export const tellColor: TSheetColorTeller = (prefab, setting) => {
  const known = usePrefabStore.getState().prefabs.find(({ id }) => id === prefab);
  const found = known === undefined ? undefined : findSetting(known.document, setting);

  return found === undefined ? null : found.kind === EPieceValue.COLOR;
};

/**
 * @description
 * Print a document as a text, with what this browser knows of the prefabs in it
 *
 * @param document - The document
 * @returns The text
 */
export function printText(document: IDocument): string {
  return printSheet(document, tellColor);
}
