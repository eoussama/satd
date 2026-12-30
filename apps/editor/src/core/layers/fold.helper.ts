import type { ILayerGroupRow } from "../types/layer.type.ts";

import { EMemberKind, listGroupsAround } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { getSelectedUnits } from "../group/unit.helper.ts";



/*
 * Which groups are open in the list of layers. It is kept beside the project, as where the list is scrolled to is: it is no step of the history,
 * and nothing of it is saved. A group is closed until somebody opens it, or something in it is selected, wherever that was done.
 */

/**
 * @description
 * Open a group in the list of layers, or close it. One that is open for what is found in it is closed for that search alone.
 *
 * @param row - The row of the group
 * @param isOpen - Whether it is to be open
 */
export function setRowOpen(row: Pick<ILayerGroupRow, "group" | "isFound">, isOpen: boolean): void {
  const { setOpen, setShut } = useLayersStore.getState();

  if (row.isFound) {
    setShut(row.group.id, !isOpen);
  }
  else {
    setOpen(useProjectStore.getState().id, [row.group.id], isOpen);
  }
}

/**
 * @description
 * Open the groups around what is selected in the list of layers, so that it shows there. A group that is selected as one stays as it is.
 */
export function openAroundSelection(): void {
  const { history } = useDocumentStore.getState();
  const document = history.present.state;
  const units = getSelectedUnits();

  if (document.groups.length === 0 || units.length === 0) {
    return;
  }

  const own = new Map(document.textdraws.map(({ group, id }) => [id, group]));
  const groups = new Map(document.groups.map(({ group, id }) => [id, group]));
  const around = new Set(units.map(({ id, kind }) => (kind === EMemberKind.GROUP ? groups : own).get(id) ?? null));

  useLayersStore.getState().setOpen(useProjectStore.getState().id, [...around].flatMap(group => listGroupsAround(document, group)), true);
}

/**
 * @description
 * Have groups that go on under other ids stay open or closed as they were. The old ids keep it as well, for when what gave them the new ones is undone.
 *
 * @param pairs - Each new id, by the old one
 */
export function carryOpen(pairs: ReadonlyMap<string, string>): void {
  const { opened, setOpen } = useLayersStore.getState();
  const { id } = useProjectStore.getState();
  const own = opened.get(id);

  setOpen(id, own === undefined ? [] : [...pairs].filter(([before]) => own.has(before)).map(([, after]) => after), true);
}
