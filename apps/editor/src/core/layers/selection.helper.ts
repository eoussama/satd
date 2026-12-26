import type { TNullable } from "@eoussama/core";

import type { IListSelection, IPickMode } from "../types/layer.type.ts";



/**
 * @description
 * List the rows from one to another, both included, in the order of the list
 *
 * @param order - The ids of the rows, from the top of the list
 * @param from - The id of the row at one end
 * @param to - The id of the row at the other end
 * @returns The ids of the rows between them, from the higher of the two
 */
function toRange(order: ReadonlyArray<string>, from: string, to: string): Array<string> {
  const start = order.indexOf(from);
  const end = order.indexOf(to);

  return order.slice(Math.min(start, end), Math.max(start, end) + 1);
}

/**
 * @description
 * Bring a selection of a list in line with the rows the list has now: a selection changes elsewhere too,
 * and the rows it counted from may be gone. The arrow keys count from the row picked last while it is still selected,
 * and from the row selected last otherwise, and so does Shift, unless that one is not in the list, as while something else is searched for.
 * A row the keyboard went to without picking it is counted from
 * for as long as the same is selected.
 *
 * @param order - The ids of the rows, from the top of the list
 * @param current - The selection as the list left it
 * @returns The selection with the row Shift counts from, which is one of the list or none, and the active one. Both are selected, but for a row that was gone to.
 */
export function settleSelection(order: ReadonlyArray<string>, current: IListSelection): IListSelection {
  const { selection, roamed = null } = current;
  const last = selection.at(-1) ?? null;
  const isRoaming = roamed === selection && current.active !== null && order.includes(current.active);
  const active = isRoaming || (current.active !== null && selection.includes(current.active)) ? current.active : last;
  const anchor = [current.anchor, active].find(id => id !== null && order.includes(id) && (id === active || selection.includes(id))) ?? null;

  return isRoaming ? { selection, anchor, active, roamed } : { selection, anchor, active };
}

/**
 * @description
 * Pick a row of a list, the way lists select.
 *
 * - A plain pick selects the row alone, and Shift counts from it from then on.
 * - A pick that toggles adds the row to the selection, or takes it out when it is selected. Shift counts from it either way.
 * - A pick that ranges selects every row from the one Shift counts from to the row, in place of what was selected,
 *   and Shift goes on counting from the same row. With nothing to count from, it is a plain pick.
 * - A pick that does both adds the range to what was selected.
 *
 * @param order - The ids of the rows, from the top of the list
 * @param current - What is selected now
 * @param id - The id of the row that is picked
 * @param mode - What the keys held with the pick ask for
 * @returns What is selected after the pick, or the current selection when the list has no such row
 */
export function pickInList(order: ReadonlyArray<string>, current: IListSelection, id: string, mode: IPickMode): IListSelection {
  if (!order.includes(id)) {
    return current;
  }

  const { selection, anchor } = settleSelection(order, current);

  if (mode.range && anchor !== null) {
    const range = toRange(order, anchor, id);
    const kept = mode.toggle ? selection.filter(selected => !range.includes(selected)) : [];

    return { selection: [...kept, ...range], anchor, active: id };
  }

  if (mode.toggle) {
    const toggled = selection.includes(id) ? selection.filter(selected => selected !== id) : [...selection, id];

    return { selection: toggled, anchor: id, active: id };
  }

  return { selection: [id], anchor: id, active: id };
}

/**
 * @description
 * Find the row a step of the keyboard leads to: as many rows after or before the one it is on, or either end of the list.
 * With no row to move from, a step down starts at the top of the list and a step up at its bottom.
 *
 * @param order - The ids of the rows, from the top of the list
 * @param current - What is selected now
 * @param step - How many rows to move down, which is below zero to move up, or Infinity and -Infinity for the ends of the list
 * @returns The id of the row, or null when the list is empty
 */
export function findStep(order: ReadonlyArray<string>, current: IListSelection, step: number): TNullable<string> {
  const { active } = settleSelection(order, current);
  const from = active === null ? -1 : order.indexOf(active);
  const start = from === -1 ? (step > 0 ? -1 : order.length) : from;

  return order[Math.min(order.length - 1, Math.max(0, start + step))] ?? null;
}

/**
 * @description
 * Move through a list with the keyboard: to the row after or before the one picked last, or to either end of the list.
 * The row moved to is picked, alone or as the end of a range when the selection is stretched.
 *
 * @param order - The ids of the rows, from the top of the list
 * @param current - What is selected now
 * @param step - How many rows to move down, which is below zero to move up, or Infinity and -Infinity for the ends of the list
 * @param extend - Whether the selection is stretched to the row moved to, as Shift asks
 * @returns What is selected after the move, or the current selection when the list is empty
 */
export function stepInList(order: ReadonlyArray<string>, current: IListSelection, step: number, extend: boolean): IListSelection {
  const id = findStep(order, current, step);

  return id === null ? current : pickInList(order, current, id, { range: extend, toggle: false });
}
