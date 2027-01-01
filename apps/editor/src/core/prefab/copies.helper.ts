import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument } from "@satd/model";
import type { TCopyChanged } from "@satd/prefab";

import type { listMeantByHand } from "../piece/own.helper.ts";
import type { IKnownPrefab, ILaidBy, IMeantCopy } from "../types/prefab.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { t } from "@satd/language";
import { EMemberKind, findSetting, readHolders } from "@satd/model";
import { ECopyChange, isAhead, isBehind, listChanges, makeUnique, putBack, readParts } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getSelectedUnits } from "../group/unit.helper.ts";
import { withoutByHand } from "../piece/own.helper.ts";
import { switchProject } from "../project/manage.helper.ts";
import { findPrefab, startTraces, updateHere } from "./follow.helper.ts";
import { followIn } from "./naming.helper.ts";
import { isPlaceable } from "./own.helper.ts";
import { createScaler } from "./scale.helper.ts";
import { readUnlike } from "./unlike.helper.ts";



/**
 * @description
 * What the step is called that puts back what was changed on a copy
 */
const PUT_BACK_LABEL = t("prefab.copies.putBack");

/**
 * @description
 * What the step is called that has a copy follow nothing anymore
 */
const UNIQUE_LABEL = t("prefab.copies.makeUnique");

/**
 * @description
 * List the copies of prefabs that are meant by what is selected: each that is selected as one, with all of it,
 * and the nearest one around anything else that is selected, with those parts of it alone
 *
 * @param state - The document and what is selected in it, as they are now unless given
 * @param ground - What a copy that is larger or smaller is laid out by, as it is in the project that is on unless given
 * @returns The copies, each once. One of a prefab that this browser does not have is a plain group, and none of them.
 */
export function readCopies(state: Pick<IDocumentState, "history" | "selectedGroups" | "selection"> = useDocumentStore.getState(), ground?: ILaidBy): ReadonlyArray<IMeantCopy> {
  const { state: document } = state.history.present;
  const { groups, textdraws } = document;
  const found = new Map<string, IMeantCopy>();

  if (!groups.some(({ copy }) => copy !== undefined)) {
    return [];
  }

  const known = new Map(groups.map(group => [group.id, group]));
  const drawn = new Map(textdraws.map(textdraw => [textdraw.id, textdraw]));
  const holders = readHolders(groups);

  for (const unit of getSelectedUnits(state)) {
    const member = unit.kind === EMemberKind.GROUP ? known.get(unit.id) : drawn.get(unit.id);
    const isWhole = unit.kind === EMemberKind.GROUP && findPrefab(known.get(unit.id)?.copy) !== null;
    const id = isWhole ? unit.id : holders.get(member?.group ?? "") ?? "";
    const { copy, name = "" } = known.get(id) ?? {};
    const prefab = findPrefab(copy);
    const { parts = new Set<string>() } = found.get(id) ?? {};

    if (copy !== undefined && prefab !== null && (isWhole || member?.part !== undefined)) {
      found.set(id, { id, name, copy, prefab, isUnlike: readUnlike(document, prefab, ground).has(id), parts: isWhole || parts === null ? null : new Set([...parts, ...listPartsIn(document, unit.id, member?.part)]) });
    }
  }

  return [...found.values()];
}

/**
 * @description
 * List the parts of a prefab a part of a copy stands for: itself, and what is in it when it is a group
 *
 * @param document - The document
 * @param id - The id of the TextDraw or the group
 * @param part - What it is in the prefab
 * @returns The ids those have in the prefab
 */
function listPartsIn(document: IDocument, id: string, part: string | undefined): Array<string> {
  const inside = [...document.groups, ...document.textdraws].filter(({ group }) => group === id);
  const isGroup = document.groups.some(group => group.id === id);

  return [...part === undefined ? [] : [part], ...isGroup ? inside.flatMap(member => listPartsIn(document, member.id, member.part)) : []];
}

/**
 * @description
 * Tell which prefab the copies that are meant are of
 *
 * @returns The prefab, or null when none is meant, or copies of several are
 */
export function readOriginal(): TNullable<IKnownPrefab> {
  const [first, ...others] = new Set(readCopies().map(({ prefab }) => prefab));

  return first === undefined || others.length > 0 ? null : first;
}

/**
 * @description
 * Open a prefab alone on a tab of its own. A tool that is taken up is put down, which would put the prefab into itself there.
 *
 * @param id - The id of the prefab
 * @returns A promise that settles with whether it shows
 */
export async function editPrefab(id: string): Promise<boolean> {
  useToolStore.getState().take(null);

  return switchProject(id);
}

/**
 * @description
 * Open the prefab the copies that are meant are of
 *
 * @returns A promise that settles with whether it shows
 */
export async function editOriginal(): Promise<boolean> {
  const prefab = readOriginal();

  return prefab !== null && editPrefab(prefab.id);
}

/**
 * @description
 * List what was changed on a copy, of the parts of it that are meant. What it was given for a setting the prefab has no longer is none that shows.
 *
 * @param document - The document
 * @param meant - The copy
 * @returns The changes. What is of the copy as a whole is only among them when all of it is meant.
 */
export function listMeantChanges(document: IDocument, meant: IMeantCopy): ReadonlyArray<TCopyChanged> {
  const { id, parts, prefab } = meant;

  return listChanges(document, id).filter(change => parts === null
    ? change.kind !== ECopyChange.SETTING || findSetting(prefab.document, change.setting) !== undefined
    : change.kind === ECopyChange.FIELD && parts.has(change.part));
}

/**
 * @description
 * Check if the prefab of a copy was changed since: it is in a later version, and bringing the copy to that would change something
 *
 * @param meant - The copy
 * @returns True if it was, false otherwise
 */
export function isLate(meant: IMeantCopy): boolean {
  return meant.isUnlike && isBehind(meant.copy, meant.prefab);
}

/**
 * @description
 * Check if a copy has something of a later version of its prefab than this browser has
 *
 * @param meant - The copy
 * @returns True if it has, false otherwise
 */
export function isEarly(meant: IMeantCopy): boolean {
  return meant.isUnlike && isAhead(meant.copy, meant.prefab);
}

/**
 * @description
 * Tell which of the copies that are meant are behind their prefab
 *
 * @returns The copies. None is in a prefab that is edited and that theirs holds by now, which it could not follow.
 */
export function listMeantBehind(): ReadonlyArray<IMeantCopy> {
  return readCopies().filter(meant => isLate(meant) && isPlaceable(meant.prefab.id));
}

/**
 * @description
 * Bring the copies that are meant up to date with their prefabs, as one step
 */
export function updateMeant(): void {
  const meant = listMeantBehind();
  const ids = new Set(meant.map(({ id }) => id));

  updateHere([...new Set(meant.map(({ prefab }) => prefab))], (_: ICopy, id) => ids.has(id));
}

/**
 * @description
 * Put back what was changed on copies, as one step: it is as the prefab has it again, and follows it. So does what was changed by hand on what is ready-made
 * go by its settings again.
 *
 * @param changed - The copies, each with the changes
 * @param byHand - What is ready-made, each with the changes. There is none unless given.
 */
export function putBackOn(changed: ReadonlyArray<readonly [meant: IMeantCopy, changes: ReadonlyArray<TCopyChanged>]>, byHand: ReturnType<typeof listMeantByHand> = []): void {
  const { change, history } = useDocumentStore.getState();
  const { state } = history.present;
  const scale = createScaler(useGameStore.getState().data, useViewStore.getState().screen);
  const followed = changed.reduce((document, [{ id, prefab }, changes]) => putBack(document, id, prefab, followIn(document, scale), changes), state);
  const next = withoutByHand(followed, byHand);

  startTraces(state, next);
  change(PUT_BACK_LABEL, () => next);
}

/**
 * @description
 * Check if a lock keeps what was changed on a copy: a TextDraw that is locked keeps what it has of its own, and a copy with one in it its size and its order.
 * What a copy was given for a setting is of all of it, and is kept where all of it is locked.
 *
 * @param document - The document
 * @param group - The id of the group of the copy
 * @param change - What was changed
 * @returns True if it does, false when the change can be put back
 */
function isKeptByLock(document: IDocument, group: string, change: TCopyChanged): boolean {
  const { locked } = useDocumentStore.getState();
  const parts = locked.size === 0 ? undefined : readParts(document).get(group)?.textdraws;

  if (parts === undefined || change.kind === ECopyChange.WITHOUT) {
    return false;
  }

  const inside = Array.from(parts.values());

  switch (change.kind) {
    case ECopyChange.FIELD:
      return locked.has(parts.get(change.part)?.id ?? "");

    case ECopyChange.SETTING:
      return inside.every(({ id }) => locked.has(id));

    default:
      return inside.some(({ id }) => locked.has(id));
  }
}

/**
 * @description
 * Tell why nothing can be put back on a copy: what it was as is not there. One that is behind is brought up to date first,
 * one of a newer version than this browser has would take on all of the older one, and a prefab that was emptied has nothing.
 *
 * @param meant - The copy
 * @returns The reason, or null when what was changed on it can be put back
 */
export function explainKept(meant: IMeantCopy): TNullable<string> {
  if (meant.prefab.document.textdraws.length === 0) {
    return t("prefab.thereIsNothingInThePrefab");
  }

  return isLate(meant) ? t("prefab.itIsBroughtUpToDateFirst") : isEarly(meant) ? t("prefab.thePrefabHereIsOlderThanThis") : null;
}

/**
 * @description
 * List the copies that are meant on which something can be put back, with all that can. What is locked stays as it is.
 *
 * @returns The copies, each with what was changed
 */
export function listMeantOwn(): ReadonlyArray<readonly [meant: IMeantCopy, changes: ReadonlyArray<TCopyChanged>]> {
  const { state } = useDocumentStore.getState().history.present;

  return readCopies()
    .filter(meant => explainKept(meant) === null)
    .map(meant => [meant, listMeantChanges(state, meant).filter(change => !isKeptByLock(state, meant.id, change))] as const)
    .filter(([, changes]) => changes.length > 0);
}

/**
 * @description
 * Turn copies of prefabs in the project that is on into plain groups that follow nothing. What is ready-made in the prefab is that in the group as well, with what the copy had.
 *
 * @param document - The document
 * @param groups - The ids of their groups. One that is no copy of a prefab this browser has stays as it is.
 * @returns The document, which is the very one it was where none of them is one
 */
export function unfollow(document: IDocument, groups: ReadonlyArray<string>): IDocument {
  const meant = document.groups.filter(({ copy, id }) => groups.includes(id) && findPrefab(copy) !== null).map(({ id }) => id);

  return meant.length === 0 ? document : makeUnique(document, meant, { toPrefab: findPrefab, following: followIn(document, createScaler(useGameStore.getState().data, useViewStore.getState().screen)) });
}

/**
 * @description
 * Check if a copy of a prefab has anything ready-made in it, be it in a copy of another one that is in the prefab
 *
 * @param copy - What its group says, or nothing for a group that is no copy
 * @param around - The ids of the prefabs around it, none unless given. One that is in itself, as two windows can bring about, is not gone into again.
 * @returns True if it has, false otherwise, as where this browser does not have the prefab
 */
function holdsMade(copy: ICopy | undefined, around: ReadonlySet<string> = new Set()): boolean {
  const prefab = findPrefab(copy);

  return prefab !== null && !around.has(prefab.id) && prefab.document.groups.some(group => group.piece !== undefined || holdsMade(group.copy, new Set([...around, prefab.id])));
}

/**
 * @description
 * Have what is ready-made in the copies of prefabs say that it is, for whoever writes what a document has: a copy does not, since it follows the prefab,
 * and a script that moves a bar has to know how wide that is when it is full all the same. Nothing else of the document is another.
 *
 * @param document - The document
 * @returns The document, which is the very one it was where no copy has anything ready-made in it
 */
export function revealPieces(document: IDocument): IDocument {
  const copies = document.groups.filter(({ copy }) => holdsMade(copy));

  return copies.length === 0 ? document : unfollow(document, copies.map(({ id }) => id));
}

/**
 * @description
 * Turn the copies that are meant into plain groups that follow nothing, as one step. Nothing that is drawn changes.
 */
export function makeMeantUnique(): void {
  const ids = readCopies().map(({ id }) => id);

  useDocumentStore.getState().change(UNIQUE_LABEL, document => unfollow(document, ids));
}
