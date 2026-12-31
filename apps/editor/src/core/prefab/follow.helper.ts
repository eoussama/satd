import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument } from "@satd/model";

import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { record } from "@satd/history";
import { listGroupsAround, listGroupTextDraws } from "@satd/model";
import { canHold, countVersion, isBehind, isCopy, listCopies, updateCopies } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { repairSelection } from "../document/selection.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { changeWork, findWork, listLoaded } from "../tabs/work.helper.ts";
import { withMembers } from "../utils/set.ts";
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
 * @param isMeant - Tells which copies are brought to it, of those that are behind
 * @returns What it has then, which is the very thing it had when none is
 */
function updateAside(work: ITabWork, prefab: IKnownPrefab, isMeant: TIsMeant): ITabWork {
  const { document: { hidden, history, locked }, view: { screen } } = work;
  const { state } = history.present;
  const next = updateCopies(state, prefab, followIn(state, createScaler(useGameStore.getState().data, screen)), isMeant);

  if (next === state) {
    return work;
  }

  const added = listNew(state, next);

  carryGuides(state, next);

  return {
    ...work,
    document: {
      ...work.document,
      ...repairSelection(work.document, next),
      history: record(history, next, { label: toLabel([prefab]), mergeKey: `update-${prefab.id}` }),
      hidden: withMembers(withMembers(hidden, added, false), listAlong(state, next, hidden), true),
      locked: withMembers(withMembers(locked, added, false), listAlong(state, next, locked), true),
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
 * @param isMeant - Tells which copies are brought to it, of those that are behind
 * @returns A promise that settles once the browser has kept them
 */
async function updateHolders(prefab: IKnownPrefab, isMeant: TIsMeant): Promise<void> {
  const prefabs = readPrefabs();
  const holders = [...prefabs.values()].filter(({ document, id }) => canHold(prefabs, id, prefab.id) && findWork(id) === null && listCopies(document, prefab.id).some(({ copy, id: group }) => isBehind(copy, prefab) && isMeant(copy, group)));

  for (const { id } of holders) {
    const wasHeld = isHeld(id);

    if (!await holdProject(id)) {
      continue;
    }

    const [, kept] = await readProject(id);

    if (kept !== null && kept.project.editor.prefab !== undefined) {
      const { document, editor } = kept.project;
      const screen = editor.screen ?? useViewStore.getState().screen;
      const next = updateCopies(document, prefab, followIn(document, createScaler(useGameStore.getState().data, screen)), isMeant);

      if (next !== document) {
        // The text it was written as is of the document before. It is written again from this one.
        const [, summary] = await writeProject(id, { ...kept.project, document: next, editor: { ...editor, sheet: null, prefab: countVersion(kept.project.editor.prefab, document, next, Date.now()) } }, Date.now(), kept.summary.updatedAt);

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
 * Have the copies of a prefab follow it that were as the version before: in each project this window has open, and in the prefabs that hold one.
 *
 * @param prefab - The prefab, as the browser keeps it now
 * @param since - The version before
 * @returns A promise that settles once all of them do
 */
export async function followEverywhere(prefab: IKnownPrefab, since: number): Promise<void> {
  const isMeant: TIsMeant = copy => copy.version === since;

  await waitForDrag();

  for (const id of listLoaded()) {
    if (findWork(id)?.project.away !== null) {
      continue;
    }

    if (id === useProjectStore.getState().id) {
      updateHere([prefab], isMeant);
    }
    else {
      changeWork(id, work => updateAside(work, prefab, isMeant));
    }
  }

  await updateHolders(prefab, isMeant);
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
 * List the prefabs that copies of a document are behind of
 *
 * @param document - The document
 * @param isMeant - Tells which copies are looked at. Every one is unless given.
 * @returns The prefabs, each once, in the order of the document
 */
export function listNewer(document: Pick<IDocument, "groups">, isMeant: TIsMeant = () => true): Array<IKnownPrefab> {
  const newer = document.groups.filter(isCopy).filter(({ copy, id }) => isMeant(copy, id)).flatMap(({ copy }) => {
    const prefab = findPrefab(copy);

    return prefab !== null && isBehind(copy, prefab) && isPlaceable(prefab.id) ? [prefab] : [];
  });

  return [...new Set(newer)];
}
