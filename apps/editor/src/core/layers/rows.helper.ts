import type { IDocument, IMemberKey, TMember, TScope } from "@satd/model";

import type { ILayerFound, ILayerGroupRow, ILayerView, TLayerRow } from "../types/layer.type.ts";

import { EMemberKind, EScope, listGroupTextDraws, listMemberTextDraws, toMembers } from "@satd/model";
import { LAYER_ARROW, LAYER_ARROW_ROOM, LAYER_INDENT, LAYER_INDENT_DEEPEST } from "../consts/layers.const.ts";
import { isSameSelection } from "../document/selection.helper.ts";
import { isSameUnit, toGroupUnit, toTextDrawUnit, toUnitText } from "../group/unit.helper.ts";



/**
 * @description
 * The scopes in the order the list of layers shows them: a player's own TextDraws over the global ones,
 * as the game always draws them (docs/rendering/order.md)
 */
export const LAYER_SCOPES: ReadonlyArray<TScope> = [EScope.PLAYER, EScope.GLOBAL];

/**
 * @description
 * What parts the key of the row of a group. No name has it, so no TextDraw has an id that is the key of a group.
 */
const PART = "\0";

/**
 * @description
 * Make the key of the row of a group. A group that holds TextDraws of both scopes has a row under each, so the key names the scope.
 *
 * @param scope - The scope the row is under
 * @param id - The id of the group
 * @returns The key, which is no id of a TextDraw
 */
export function toGroupRowKey(scope: TScope, id: string): string {
  return `${PART}${scope}${PART}${id}`;
}

/**
 * @description
 * Tell how far the icon of a row is from the left of the list
 *
 * @param depth - How many groups the row is in
 * @returns The distance, in CSS pixels
 */
export function getRowIndent(depth: number): number {
  return LAYER_ARROW + LAYER_ARROW_ROOM + Math.min(depth, LAYER_INDENT_DEEPEST) * LAYER_INDENT;
}

/**
 * @description
 * Tell what the row with a key is of
 *
 * @param key - The key
 * @returns The group or the TextDraw
 */
export function readRowKey(key: string): IMemberKey {
  return key.startsWith(PART) ? toGroupUnit(key.slice(key.indexOf(PART, 1) + 1)) : toTextDrawUnit(key);
}

/**
 * @description
 * Find the key of the row of something: the first it has, for a group that stands in both scopes
 *
 * @param document - The document
 * @param unit - The group or the TextDraw
 * @returns The key
 */
export function findRowKey(document: Pick<IDocument, "groups" | "textdraws">, unit: IMemberKey): string {
  if (unit.kind === EMemberKind.TEXTDRAW) {
    return unit.id;
  }

  const inside = new Set(listGroupTextDraws(document, [unit.id]));
  const scopes = new Set(document.textdraws.filter(({ id }) => inside.has(id)).map(({ scope }) => scope));

  return toGroupRowKey(LAYER_SCOPES.find(scope => scopes.has(scope)) ?? EScope.GLOBAL, unit.id);
}

/**
 * @description
 * Tell what of a group shows under a scope while something is searched for: what is found in it there, and the groups in it that were found themselves
 *
 * @param members - What is right in the group
 * @param scope - The scope
 * @param found - What is found
 * @returns What shows
 */
function listFound(members: ReadonlyArray<TMember>, scope: TScope, found: ILayerFound): ReadonlyArray<TMember> {
  return members.filter(member => member.scopes.includes(scope) && (member.kind === EMemberKind.TEXTDRAW
    ? found.textdraws.has(member.textdraw.id)
    : found.groups.has(member.group.id) || listFound(member.members, scope, found).length > 0));
}

/**
 * @description
 * Lay the TextDraws of a document out as the rows of the list of layers, the way the game stacks them:
 * what is drawn over the rest comes first. A player's own TextDraws are over the global ones, each scope under a row
 * that heads it, and within a scope the TextDraw created last is the first, since the game draws it over the others.
 * Both scopes are headed even when one has no TextDraw, so that there is somewhere to drag one to. A document with no TextDraw has no row.
 *
 * A group is one row, with what is in it under it while it is open. One that holds TextDraws of both scopes has a row under each of them,
 * with what is of that scope in it.
 *
 * Where only some of it is to show, as while something is searched for, a scope with none of that is not headed, and a group is open that has some of it in it,
 * unless it was closed since. A group that was found itself, and nothing in it, is open where it was, with all that is in it.
 *
 * @param document - The document
 * @param view - What of it shows: all of it, with every group closed, unless given
 * @returns The rows, from the top of the list
 */
export function toLayerRows(document: Pick<IDocument, "groups" | "textdraws">, view: ILayerView = {}): Array<TLayerRow> {
  const { found = null, opened = new Set(), shut = new Set() } = view;
  const members = document.textdraws.length === 0 ? [] : toMembers(document);
  const rows: Array<TLayerRow> = [];

  /**
   * @description
   * Add the rows of what stands somewhere in a scope, and of what is in each group there that is open
   *
   * @param inside - What stands there and shows, in the drawing order
   * @param scope - The scope
   * @param depth - How many groups are around it
   */
  const add = (inside: ReadonlyArray<TMember>, scope: TScope, depth: number): void => {
    const own = inside.filter(member => member.scopes.includes(scope)).reverse();

    for (const [index, member] of own.entries()) {
      const place = { scope, depth, position: index + 1, count: own.length };

      if (member.kind === EMemberKind.TEXTDRAW) {
        rows.push({ type: "textdraw", key: member.textdraw.id, textdraw: member.textdraw, ...place });
        continue;
      }

      const { id } = member.group;
      const shown = found === null ? member.members : listFound(member.members, scope, found);
      const isFound = found !== null && shown.length > 0;
      const isOpen = isFound ? !shut.has(id) : opened.has(id);
      const textdraws = listMemberTextDraws(member.members);
      const here = member.scopes.length === 1 ? textdraws.length : textdraws.filter(textdraw => textdraw.scope === scope).length;

      rows.push({ type: "group", key: toGroupRowKey(scope, id), group: member.group, isOpen, isFound, textdraws: textdraws.map(textdraw => textdraw.id), here, ...place });

      if (isOpen) {
        add(isFound || found === null ? shown : member.members, scope, depth + 1);
      }
    }
  };

  for (const scope of members.length === 0 ? [] : LAYER_SCOPES) {
    const shown = found === null ? members : listFound(members, scope, found);

    if (found === null || shown.length > 0) {
      rows.push({ type: "scope", scope, count: document.textdraws.filter(textdraw => textdraw.scope === scope).length });
      add(shown, scope, 0);
    }
  }

  return rows;
}

/**
 * @description
 * List the keys of the rows that can be selected, those of TextDraws and of groups, in the order of the rows
 *
 * @param rows - The rows of the list of layers
 * @returns The keys, from the top of the list
 */
export function toLayerOrder(rows: ReadonlyArray<TLayerRow>): Array<string> {
  return rows.flatMap(row => row.type === "scope" ? [] : [row.key]);
}

/**
 * @description
 * List the TextDraws of a document in the order the list of layers has them, whatever is open in it
 *
 * @param document - The document
 * @returns Their ids, from the top of the list
 */
export function listLayers(document: Pick<IDocument, "textdraws">): Array<string> {
  return LAYER_SCOPES.flatMap(scope => document.textdraws.filter(textdraw => textdraw.scope === scope).map(textdraw => textdraw.id).reverse());
}

/**
 * @description
 * Take what is selected as rows of the list of layers. A group that is under both scopes has a row in each.
 *
 * @param units - The groups that are selected as one, and the TextDraws, in the order they were selected
 * @param order - The keys of the rows the list has
 * @returns The keys of their rows, in that order. Something that has no row now goes by the first it could have.
 */
export function toSelectedRows(units: ReadonlyArray<IMemberKey>, order: ReadonlyArray<string>): Array<string> {
  const rows = new Set(order);

  return units.flatMap((unit) => {
    if (unit.kind === EMemberKind.TEXTDRAW) {
      return [unit.id];
    }

    const keys = LAYER_SCOPES.map(scope => toGroupRowKey(scope, unit.id));
    const shown = keys.filter(key => rows.has(key));

    return shown.length === 0 ? keys.slice(0, 1) : shown;
  });
}

/**
 * @description
 * Take rows of the list of layers as what they are of, each thing once
 *
 * @param keys - The keys of the rows
 * @returns The groups and the TextDraws, in the order of the first row of each
 */
export function toRowUnits(keys: ReadonlyArray<string>): Array<IMemberKey> {
  return [...new Map(keys.map(readRowKey).map(unit => [toUnitText(unit), unit])).values()];
}

/**
 * @description
 * Check if two rows are of the same thing, as the two rows of a group that is under both scopes are
 *
 * @param first - The key of a row
 * @param second - The key of another
 * @returns True if they are, false otherwise
 */
export function isSameLayer(first: string, second: string): boolean {
  return first === second || isSameUnit(readRowKey(first), readRowKey(second));
}

/**
 * @description
 * Make the id a row has on the page, by which the list says which of its rows the keyboard is on.
 * The id of a TextDraw comes from its name, which may hold blanks, and an id of the page may not: they are written as their numbers.
 *
 * @param key - The key of the row
 * @returns The id of the row
 */
export function toLayerRowId(key: string): string {
  // One letter more tells a group from any TextDraw.
  const id = key.startsWith(PART) ? `layers-${key.slice(1).replace(PART, "-")}` : `layer-${key}`;

  return id.replace(/[\s%]/g, blank => `%${blank.charCodeAt(0).toString(16)}`);
}

/**
 * @description
 * Check if the row of a group shows what it did, for the list to leave it as it is
 *
 * @param first - The row
 * @param second - The row it was
 * @returns True if nothing of it is another, false otherwise
 */
export function isSameGroupRow(first: ILayerGroupRow, second: ILayerGroupRow): boolean {
  return first.group === second.group
    && first.key === second.key
    && first.isOpen === second.isOpen
    && first.isFound === second.isFound
    && first.depth === second.depth
    && first.position === second.position
    && first.count === second.count
    && first.here === second.here
    && isSameSelection(first.textdraws, second.textdraws);
}
