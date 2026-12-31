import type { IDocument, ITextDraw } from "@satd/model";

import type { IKnownPrefab } from "../core/types/prefab.type.ts";

import { createTextDraw } from "@satd/model";
import { createCopyContent, createPrefab, shiftCopies } from "@satd/prefab";
import { insertTextDraws } from "../core/document/document.helper.ts";
import { shiftTextDraw } from "../core/move/move.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { usePrefabStore } from "../state/prefab.state.ts";
import { nest } from "./groups.ts";



/**
 * @description
 * Make a prefab of the tests: a box, a text over it and an icon in a group of its own
 *
 * @param id - The id of the prefab
 * @param name - What it is called
 * @returns The prefab, which nobody knows of yet
 */
export function makePrefab(id: string = "p1", name: string = "Button"): IKnownPrefab {
  const document = nest({ button: ["back", "label", { art: ["icon"] }] });
  const label = createTextDraw({ id: "label", name: "label", text: "Button", group: "button", position: { x: 110, y: 104 }, textSize: { x: 190, y: 10 } });

  return { ...createPrefab({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "label" ? label : textdraw) }, "button", { id, name, now: 1000 }), customs: [], screen: null, background: null, hoverColor: null, hoverNamed: null, hidden: [], locked: [] };
}

/**
 * @description
 * Have the editor know some prefabs, as if the browser kept them
 *
 * @param prefabs - The prefabs
 */
export function knowPrefabs(...prefabs: ReadonlyArray<IKnownPrefab>): void {
  prefabs.forEach(prefab => usePrefabStore.getState().put(prefab));
}

/**
 * @description
 * Edit a document with copies of a prefab over what else is in it, with nothing selected
 *
 * @param document - The document, without them
 * @param prefab - The prefab
 * @param offsets - How far across each copy stands from where the prefab does
 * @returns The document
 */
export function editCopies(document: IDocument, prefab: IKnownPrefab, ...offsets: ReadonlyArray<number>): IDocument {
  const { groups, textdraws } = createCopyContent(prefab);
  const copied = offsets.reduce((next, x) => insertTextDraws(next, textdraws.map(textdraw => shiftTextDraw(textdraw, { x, y: 0 })), shiftCopies(groups, { x, y: 0 }))[0], document);

  useDocumentStore.getState().open(copied);

  return copied;
}

/**
 * @description
 * Change a prefab, as a version of its own that is a second later
 *
 * @param prefab - The prefab
 * @param id - The id of the TextDraw that is changed
 * @param change - What is other about it
 * @returns The prefab
 */
export function revisePrefab(prefab: IKnownPrefab, id: string, change: Partial<ITextDraw>): IKnownPrefab {
  const version = prefab.version + 1000;

  return { ...prefab, version, shaped: version, document: { ...prefab.document, textdraws: prefab.document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, ...change } : textdraw) } };
}
