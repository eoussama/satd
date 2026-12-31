import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument } from "@satd/model";
import type { ISize } from "@satd/viewport";

import type { IKnownPrefab, ILaidBy } from "../types/prefab.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { record } from "@satd/history";
import { listGroupsAround, listGroupTextDraws } from "@satd/model";
import { canHold, countVersion, createUnlikeList, isBehind, isCopy, listCopies, updateCopies } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { keepNumbers } from "../document/number.helper.ts";
import { repairSelection } from "../document/selection.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { settleAside } from "../palette/settle.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { changeWork, findWork, listLoaded } from "../tabs/work.helper.ts";
import { withMembers } from "../utils/set.ts";
import { isSameSize } from "../view/screen.helper.ts";
import { holdProject, isHeld, releaseProject } from "../window/hold.helper.ts";
import { followIn } from "./naming.helper.ts";
import { isPlaceable, readPrefabs } from "./own.helper.ts";
import { createScaler } from "./scale.helper.ts";



/*
 * How the copies of a prefab follow it.
 *
 * Once the browser has kept another version of a prefab, the copies that were as the version before go along in every project this window has open, as one step
 * of each. One that was behind already, as after an undo, was left so by somebody and is left alone. A project that is opened later is not touched
 * either: it says that there is something newer, and is brought to it when it is told to.
 *
 * Which version a copy says it is as is not enough to tell that it is behind. One prefab goes from browser to browser and back, and is in another version
 * in each at times with nothing else about it, and one that is changed and changed back is in another one too. So what a copy has is looked at as well.
 */

/**
 * @description
 * Tells which copies of a prefab are meant
 *
 * @param copy - What a copy says of itself
 * @param id - The id of its group
 * @returns True if it is, false otherwise
 */
export type TIsMeant = (copy: ICopy, id: string) => boolean;

/**
 * @description
 * What lists the copies that are not as a prefab is, with what it lays them out by
 */
interface ICompared extends ILaidBy {

  /**
   * @description
   * Lists those of a document, and remembers what it found
   */
  readonly list: (document: IDocument) => ReadonlySet<string>;
}

/**
 * @description
 * What each prefab was compared with last. All that tells of copies asks for it, some of that with every move of the camera, and a prefab is never changed in place.
 */
const compared = new WeakMap<IKnownPrefab, ICompared>();

/**
 * @description
 * List the copies of a document that are not as a prefab is, but for what is their own, whatever the versions of the two say.
 * After a change of the document only the copies that changed are looked at again, until it is shown on another screen or with other game files.
 *
 * @param document - The document
 * @param prefab - The prefab
 * @param ground - What the copies are laid out by, as they are in the project that is on unless given
 * @returns The ids of their groups
 */
export function readUnlike(document: IDocument, prefab: IKnownPrefab, ground: ILaidBy = { data: useGameStore.getState().data, screen: useViewStore.getState().screen }): ReadonlySet<string> {
  const { data, screen } = ground;
  const known = compared.get(prefab);

  if (known !== undefined && known.data === data && isSameSize(known.screen, screen)) {
    return known.list(document);
  }

  const list = createUnlikeList(prefab, createScaler(data, screen));

  compared.set(prefab, { data, screen, list });

  return list(document);
}

/**
 * @description
 * Make what tells which copies of a document go along as a prefab becomes another: those that were as it was before and are not as it is now
 *
 * @param document - The document
 * @param prefab - The prefab as it is now
 * @param before - The prefab as it was
 * @param screen - The target screen of the document, in pixels
 * @returns Tells of a copy whether it does
 */
function createGoing(document: IDocument, prefab: IKnownPrefab, before: IKnownPrefab, screen: ISize): TIsMeant {
  const ground = { data: useGameStore.getState().data, screen };
  const [left, unlike] = [readUnlike(document, before, ground), readUnlike(document, prefab, ground)];

  return (_, id) => !left.has(id) && unlike.has(id);
}

/**
 * @description
 * Tell what a step is called that brings copies to their prefabs
 *
 * @param prefabs - The prefabs
 * @returns The name of the step
 */
function toLabel(prefabs: ReadonlyArray<IKnownPrefab>): string {
  const [first] = prefabs;

  return first !== undefined && prefabs.length === 1 ? `Update ${first.document.name}` : "Update prefabs";
}

/**
 * @description
 * List the TextDraws of a document that another one did not have
 *
 * @param before - The other document
 * @param after - The document
 * @returns Their ids
 */
export function listNew(before: IDocument, after: IDocument): Array<string> {
  const known = new Set(before.textdraws.map(({ id }) => id));

  return after.textdraws.filter(({ id }) => !known.has(id)).map(({ id }) => id);
}

/**
 * @description
 * List what comes into copies and goes along with all that was in one: a copy that is hidden or locked as a whole stays so with what comes into it
 *
 * @param before - The document as it was
 * @param after - The document with what comes in
 * @param marked - The ids of what is hidden, or of what is locked
 * @returns The ids of what comes in and is to be so as well
 */
function listAlong(before: IDocument, after: IDocument, marked: ReadonlySet<string>): Array<string> {
  const added = new Set(marked.size === 0 ? [] : listNew(before, after));
  const isWhole = (group: string): boolean => {
    const inside = listGroupTextDraws(before, [group]);

    return inside.length > 0 && inside.every(id => marked.has(id));
  };

  return after.textdraws.filter(({ group, id }) => added.has(id) && listGroupsAround(after, group).some(isWhole)).map(({ id }) => id);
}

/**
 * @description
 * Start what the editor keeps beside the document for what comes into copies of the project that is on, before it does: each is shown and free,
 * but in a copy that is hidden or locked as a whole
 *
 * @param before - The document as it was
 * @param after - The document with what comes in
 */
export function startTraces(before: IDocument, after: IDocument): void {
  const { hidden, locked, setHidden, setLocked } = useDocumentStore.getState();

  forgetTraces(listNew(before, after));
  setHidden(listAlong(before, after, hidden), true);
  setLocked(listAlong(before, after, locked), true);
}

/**
 * @description
 * Tell what is hidden or locked in a project that is not on, once something came into copies in it: that is shown and free, but in a copy that is so as a whole
 *
 * @param before - The document as it was
 * @param after - The document with what comes in
 * @param marked - The ids of what is hidden, or of what is locked
 * @returns The ids of what is then
 */
function markAlong(before: IDocument, after: IDocument, marked: ReadonlySet<string>): ReadonlySet<string> {
  return withMembers(withMembers(marked, listNew(before, after), false), listAlong(before, after, marked), true);
}

/**
 * @description
 * Bring copies in the project that is on to their prefabs, as one step. Updates that follow one another with nothing done in between are one step together.
 *
 * @param prefabs - The prefabs
 * @param isMeant - Tells which copies are brought to them, of those that are behind. Every one is unless given.
 */
export function updateHere(prefabs: ReadonlyArray<IKnownPrefab>, isMeant: TIsMeant = () => true): void {
  const { change, history } = useDocumentStore.getState();
  const { screen } = useViewStore.getState();
  const { state } = history.present;
  const scale = createScaler(useGameStore.getState().data, screen);
  const next = prefabs.filter(({ id }) => isPlaceable(id)).reduce((document, prefab) => updateCopies(document, prefab, followIn(document, scale), isMeant), state);

  if (next !== state) {
    startTraces(state, next);
    change(toLabel(prefabs), () => next, `update-${prefabs.map(({ id }) => id).join()}`);
  }
}

/**
 * @description
 * Bring copies in a project whose tab is not on to a prefab, as one step of it
 *
 * @param work - What the window has of the project
 * @param prefab - The prefab
 * @param before - The prefab as it was. The copies that are not as that were left so, and stay as they are.
 * @returns What it has then, which is the very thing it had when none is
 */
function updateAside(work: ITabWork, prefab: IKnownPrefab, before: IKnownPrefab): ITabWork {
  const { document: { hidden, history, locked }, view: { hoverNamed, screen } } = work;
  const { state } = history.present;
  const next = settleAside(state, keepNumbers(state, updateCopies(state, prefab, followIn(state, createScaler(useGameStore.getState().data, screen)), createGoing(state, prefab, before, screen))), hoverNamed);

  if (next === state) {
    return work;
  }

  carryGuides(state, next);

  return {
    ...work,
    document: {
      ...work.document,
      ...repairSelection(work.document, next),
      history: record(history, next, { label: toLabel([prefab]), mergeKey: `update-${prefab.id}` }),
      hidden: markAlong(state, next, hidden),
      locked: markAlong(state, next, locked),
    },
  };
}

/**
 * @description
 * Wait for a drag on the canvas to be over
 *
 * @returns A promise that settles once none goes on
 */
async function waitForDrag(): Promise<void> {
  if (useDocumentStore.getState().history.gesture === null) {
    return;
  }

  return new Promise((resolve) => {
    const stop = useDocumentStore.subscribe(({ history }) => {
      if (history.gesture === null) {
        stop();
        resolve();
      }
    });
  });
}

/**
 * @description
 * Bring the other prefabs that hold a copy of a prefab to it, and with that their own copies. One that is open in a tab is changed there. One that another window has
 * is for that window, and so is one that the prefab holds itself, which has no end.
 *
 * @param prefab - The prefab
 * @param before - The prefab as it was. The copies that are not as that were left so, and stay as they are.
 * @returns A promise that settles once the browser has kept them
 */
async function updateHolders(prefab: IKnownPrefab, before: IKnownPrefab): Promise<void> {
  const prefabs = readPrefabs();
  const holders = [...prefabs.values()].filter(({ document, id }) => canHold(prefabs, id, prefab.id) && findWork(id) === null && listCopies(document, prefab.id).some(({ copy }) => isBehind(copy, prefab)));

  for (const { id } of holders) {
    const wasHeld = isHeld(id);

    if (!await holdProject(id)) {
      continue;
    }

    const [, kept] = await readProject(id);

    if (kept !== null && kept.project.editor.prefab !== undefined) {
      const { document, editor } = kept.project;
      const screen = editor.screen ?? useViewStore.getState().screen;
      const next = settleAside(document, keepNumbers(document, updateCopies(document, prefab, followIn(document, createScaler(useGameStore.getState().data, screen)), createGoing(document, prefab, before, screen))), editor.hoverNamed);

      if (next !== document) {
        const keepMarks = (marked: ReadonlyArray<string>): Array<string> => {
          const along = markAlong(document, next, new Set(marked));

          return next.textdraws.filter(textdraw => along.has(textdraw.id)).map(textdraw => textdraw.id);
        };
        const mark = countVersion(kept.project.editor.prefab, document, next, Date.now());
        // The text it was written as is of the document before. It is written again from this one.
        const [, summary] = await writeProject(id, { ...kept.project, document: next, editor: { ...editor, hidden: keepMarks(editor.hidden), locked: keepMarks(editor.locked), sheet: null, prefab: mark } }, Date.now(), kept.summary.updatedAt);

        if (summary !== null) {
          useProjectStore.getState().keep(summary, null);
        }
      }
    }

    if (!wasHeld) {
      releaseProject(id);
    }
  }
}

/**
 * @description
 * Have the copies of a prefab follow it that were as it was before: in each project this window has open, and in the prefabs that hold one.
 *
 * @param prefab - The prefab, as the browser keeps it now
 * @param before - The prefab as it was before
 * @returns A promise that settles once all of them do
 */
export async function followEverywhere(prefab: IKnownPrefab, before: IKnownPrefab): Promise<void> {
  await waitForDrag();

  for (const id of listLoaded()) {
    if (findWork(id)?.project.away !== null) {
      continue;
    }

    if (id === useProjectStore.getState().id) {
      updateHere([prefab], createGoing(useDocumentStore.getState().history.present.state, prefab, before, useViewStore.getState().screen));
    }
    else {
      changeWork(id, work => updateAside(work, prefab, before));
    }
  }

  await updateHolders(prefab, before);
}

/**
 * @description
 * Find the prefab a group is a copy of, among those of this browser. A copy of one this browser does not have is a plain group to it.
 *
 * @param copy - What the group says of it, or undefined for a group that says nothing
 * @returns The prefab, or null when it is no copy or the prefab is not here
 */
export function findPrefab(copy: ICopy | undefined): TNullable<IKnownPrefab> {
  return copy === undefined ? null : readPrefabs().get(copy.prefab) ?? null;
}

/**
 * @description
 * List the prefabs that copies of the document being edited are behind of: those that have something for a copy to follow
 *
 * @param document - The document
 * @returns The prefabs, each once, in the order of the document
 */
export function listNewer(document: IDocument): Array<IKnownPrefab> {
  const newer = document.groups.filter(isCopy).flatMap(({ copy, id }) => {
    const prefab = findPrefab(copy);

    return prefab !== null && isBehind(copy, prefab) && isPlaceable(prefab.id) && readUnlike(document, prefab).has(id) ? [prefab] : [];
  });

  return [...new Set(newer)];
}
