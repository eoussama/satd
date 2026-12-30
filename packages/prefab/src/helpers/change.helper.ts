import type { IDocument, TOwnField } from "@satd/model";

import type { IFollowing, IPrefab, TCopyChanged } from "../types/index.ts";

import { EOwnField } from "@satd/model";

import { ECopyChange } from "../enums/index.ts";
import { isCopy, readParts } from "./copy.helper.ts";
import { followPrefab } from "./update.helper.ts";



/**
 * @description
 * The fields that say where a TextDraw is and how large, which are looked up in the prefab once one of them is put back
 */
const NUMBERS: ReadonlySet<TOwnField> = new Set<TOwnField>([EOwnField.POSITION, EOwnField.LETTER_SIZE, EOwnField.TEXT_SIZE]);

/**
 * @description
 * List what was changed on a copy: everything about it that does not follow the prefab, but for where it stands
 *
 * @param document - The document
 * @param group - The id of the group of the copy
 * @returns The changes: of its TextDraws in the order of the document, then what was taken out, then what is of the copy as a whole.
 * There are none for a group that is no copy.
 */
export function listChanges(document: IDocument, group: string): Array<TCopyChanged> {
  const copy = document.groups.find(({ id }) => id === group)?.copy;
  const parts = readParts(document).get(group);

  if (copy === undefined || parts === undefined) {
    return [];
  }

  return [
    ...Array.from(parts.textdraws).flatMap(([part, { own = [] }]) => own.map((field): TCopyChanged => ({ kind: ECopyChange.FIELD, part, field }))),
    ...copy.without.map((part): TCopyChanged => ({ kind: ECopyChange.WITHOUT, part })),
    ...copy.isArranged ? [{ kind: ECopyChange.ORDER } as const] : [],
    ...copy.scale.x === 1 && copy.scale.y === 1 ? [] : [{ kind: ECopyChange.SIZE } as const],
  ];
}

/**
 * @description
 * Put back what was changed on a copy: it is as the prefab has it again, and follows it
 *
 * @param document - The document
 * @param group - The id of the group of the copy
 * @param prefab - Its prefab, in the version the copy is as
 * @param following - What the document has to say to what comes into it
 * @param changes - What is put back
 * @returns The document after that, which is the very one it was when it has no such copy
 */
export function putBack(document: IDocument, group: string, prefab: IPrefab, following: IFollowing, changes: ReadonlyArray<TCopyChanged>): IDocument {
  const fields = new Map<string, Set<TOwnField>>();
  const kinds = new Set(changes.map(({ kind }) => kind));
  const back = new Set<string>();

  for (const change of changes) {
    if (change.kind === ECopyChange.FIELD) {
      fields.set(change.part, (fields.get(change.part) ?? new Set()).add(change.field));
    }
    else if (change.kind === ECopyChange.WITHOUT) {
      back.add(change.part);
    }
  }

  const loosened = new Map(Array.from(readParts(document).get(group)?.textdraws ?? []).flatMap(([part, textdraw]) => {
    const { own = [], ...rest } = textdraw;
    const kept = own.filter(field => fields.get(part)?.has(field) !== true);

    return kept.length === own.length ? [] : [[textdraw, kept.length === 0 ? rest : { ...rest, own: kept }] as const];
  }));
  const isStretched = kinds.has(ECopyChange.SIZE);
  const isAstray = (part: string): boolean => isStretched || [...fields.get(part) ?? []].some(field => NUMBERS.has(field));
  const next = loosened.size === 0 ? document : { ...document, textdraws: document.textdraws.map(textdraw => loosened.get(textdraw) ?? textdraw) };

  return followPrefab(next, prefab, following, (copy, id) => id !== group
    ? null
    : {
        ...copy,
        without: copy.without.filter(part => !back.has(part)),
        isArranged: copy.isArranged && !kinds.has(ECopyChange.ORDER),
        scale: isStretched ? { x: 1, y: 1 } : copy.scale,
      }, isAstray);
}

/**
 * @description
 * Check if a group of a document is a copy of a prefab
 *
 * @param document - The document
 * @param group - The id of the group
 * @param prefab - The id of the prefab
 * @returns True if it is, false otherwise
 */
export function isCopyOf(document: Pick<IDocument, "groups">, group: string, prefab: string): boolean {
  return document.groups.some(other => other.id === group && isCopy(other) && other.copy.prefab === prefab);
}
