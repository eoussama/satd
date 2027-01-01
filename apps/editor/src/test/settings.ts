import type { IDocument, ISettingPlace, TPieceValue, TSettingField } from "@satd/model";

import type { IKnownPrefab } from "../core/types/prefab.type.ts";

import { createTextDraw, EMemberKind, EPieceKind, EPieceSetting, getGiven, withGiven } from "@satd/model";
import { addSetting, createPrefab, settleSettings, takeSetting } from "@satd/prefab";
import { useDocumentStore } from "../state/document.state.ts";
import { usePrefabStore } from "../state/prefab.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { nest } from "./groups.ts";
import { putPiece } from "./pieces.ts";



/**
 * @description
 * Name a field of a TextDraw that can take a setting
 *
 * @param id - The id of the TextDraw
 * @param field - The field
 * @returns Where it is
 */
export function onTextDraw(id: string, field: TSettingField): ISettingPlace {
  return { kind: EMemberKind.TEXTDRAW, id, field };
}

/**
 * @description
 * Name something that is set on what is ready-made and can take a setting
 *
 * @param id - The id of its group
 * @param field - Which of its settings
 * @returns Where it is
 */
export function onPiece(id: string, field: string): ISettingPlace {
  return { kind: EMemberKind.GROUP, id, field };
}

/**
 * @description
 * Make the prefab of a card in a shop, with settings: its name, its price, one color for the price, its bar and its button, how full the bar is, and how round the button
 *
 * @returns The prefab, which nobody knows of yet
 */
export function makeCard(): IKnownPrefab {
  const texts = [
    createTextDraw({ id: "title", name: "title", group: "card", text: "Pistol", position: { x: 200, y: 100 } }),
    createTextDraw({ id: "price", name: "price", group: "card", text: "$1,200", position: { x: 200, y: 112 }, color: 0xF2C14EFF }),
  ];
  const bare = nest({ card: ["title", "price"] });
  const drawn = [
    [EPieceKind.BAR, { [EPieceSetting.FULL]: 80, [EPieceSetting.COLOR]: 0xF2C14EFF }, { x: 200, y: 130 }, { x: 74, y: 5 }] as const,
    [EPieceKind.BUTTON, { [EPieceSetting.TEXT]: "Buy", [EPieceSetting.COLOR]: 0xF2C14EFF, [EPieceSetting.CORNER]: 0 }, { x: 200, y: 140 }, { x: 74, y: 18 }] as const,
  ].reduce<IDocument>((next, [kind, values, place, size]) => putPiece(next, kind, values, place, size), { ...bare, textdraws: texts });
  const held = {
    ...drawn,
    groups: drawn.groups.map(group => group.id === "card" ? group : { ...group, group: group.group ?? "card" }),
  };
  const prefab = createPrefab(held, "card", { id: "card", name: "Card", now: 1000 });
  const steps: ReadonlyArray<readonly [ISettingPlace, string]> = [[onTextDraw("title", "text"), "Name"], [onTextDraw("price", "text"), "Price"], [onTextDraw("price", "color"), "Accent"], [onPiece("bar", "full"), "Stock"], [onPiece("button", "corner"), "Corner"]];
  const named = steps.reduce((next, [place, name]) => settleSettings(next, addSetting(next, [place], name)[0]), prefab.document);
  const document = settleSettings(named, takeSetting(named, [onPiece("bar", "color"), onPiece("button", "color")], "accent"));

  return { ...prefab, document, customs: [], screen: null, background: null, hoverColor: null, hoverNamed: null, hidden: [], locked: [] };
}

/**
 * @description
 * Open a prefab alone, as on its own tab, with nothing selected
 *
 * @param prefab - The prefab, which the editor knows of from then on
 */
export function editPrefabAlone(prefab: IKnownPrefab): void {
  const { document, id, origin, shaped, version } = prefab;

  usePrefabStore.getState().put(prefab);
  useProjectStore.setState({ id, prefab: { version, shaped, origin } });
  useDocumentStore.getState().open(document);
}

/**
 * @description
 * Have a copy in the project that is on say that it was given something for a setting, as one step
 *
 * @param group - The id of its group
 * @param setting - The id of the setting
 * @param value - What it is given, or null for what the prefab has
 */
export function giveCopy(group: string, setting: string, value: TPieceValue | null): void {
  useDocumentStore.getState().change("Change", document => ({
    ...document,
    groups: document.groups.map(other => other.id === group && other.copy !== undefined ? { ...other, copy: withGiven(other.copy, setting, value === null ? null : { value, named: undefined }) } : other),
  }));
}

/**
 * @description
 * Read what a copy in the project that is on was given for a setting
 *
 * @param group - The id of its group
 * @param setting - The id of the setting
 * @returns The value, or null where it has it from the prefab
 */
export function readGiven(group: string, setting: string): TPieceValue | null {
  const copy = useDocumentStore.getState().history.present.state.groups.find(({ id }) => id === group)?.copy;

  return copy === undefined ? null : getGiven(copy, setting)?.value ?? null;
}
