import type { IDocument } from "@satd/model";

import type { IProjectRecord } from "../types/storage.type.ts";

import { record } from "@satd/history";
import { t } from "@satd/language";
import { countVersion } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { holdUntilGone } from "../cleaning/clean.helper.ts";
import { listProjectUses } from "../cleaning/uses.helper.ts";
import { renameDocument } from "../document/document.helper.ts";
import { repairSelection } from "../document/selection.helper.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { settleAside } from "../palette/settle.helper.ts";
import { deleteInTurn } from "../project/autosave.helper.ts";
import { askToDelete, removeProject } from "../project/manage.helper.ts";
import { readProject, readProjectRecord, writeProject, writeProjectRecord } from "../storage/projects.helper.ts";
import { deleteTie } from "../storage/ties.helper.ts";
import { takeTabOut } from "../tabs/closing.helper.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { changeWork, findWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { holdProject, isHeld, releaseProject } from "../window/hold.helper.ts";
import { readPrefabs } from "./known.helper.ts";



/*
 * What is done with a prefab from outside of its own tab. One that is open is changed there, as a step that can be undone in it.
 * One that is not is read, changed and kept again, in the one window that has it.
 */

/**
 * @description
 * Say that a prefab is for another window to change, which has it open
 *
 * @param id - The id of the prefab
 * @returns False, since nothing was done with it here
 */
function leaveToOther(id: string): false {
  notify(t("prefab.nameIsOpenInAnotherWindow", { name: readPrefabs().get(id)?.document.name ?? t("prefab.thePrefab") }), { tone: EToastTone.ERROR });

  return false;
}

/**
 * @description
 * Read a prefab the browser keeps and hold on to it while something is done with it, unless another window has it open, which is said
 *
 * @param id - The id of the prefab
 * @param act - What is done with it
 * @returns A promise that settles once it is done, with false when nothing was
 */
export async function withHeld(id: string, act: () => Promise<boolean>): Promise<boolean> {
  const wasHeld = isHeld(id);

  if (!await holdProject(id)) {
    return leaveToOther(id);
  }

  const isDone = await act();

  if (!wasHeld) {
    releaseProject(id);
  }

  return isDone;
}

/**
 * @description
 * Change the document of a prefab that may be open or not
 *
 * @param id - The id of the prefab
 * @param label - What the step is called where it is open
 * @param make - Makes the changed document
 * @returns A promise that settles with whether it was changed
 */
export async function changePrefab(id: string, label: string, make: (document: IDocument) => IDocument): Promise<boolean> {
  // One that is on a tab here can have been taken over by another window, and only shows then.
  if ((findWork(id)?.project.away ?? null) !== null) {
    return leaveToOther(id);
  }

  if (id === useProjectStore.getState().id) {
    useDocumentStore.getState().change(label, make);

    return true;
  }

  if (findWork(id) !== null) {
    changeWork(id, (work) => {
      const { state } = work.document.history.present;
      const next = settleAside(state, make(state), work.view.hoverNamed);

      carryGuides(state, next);

      return { ...work, document: { ...work.document, ...repairSelection(work.document, next), history: record(work.document.history, next, { label }) } };
    });

    return true;
  }

  return withHeld(id, async () => {
    const [unread, kept] = await readProject(id);

    if (kept === null) {
      notify(`${t("prefab.thePrefabCouldNotBeChanged")} ${unread?.message ?? t("prefab.itIsNotInThisBrowserAnymore")}`, { tone: EToastTone.ERROR });

      return false;
    }

    const { document, editor } = kept.project;
    const next = settleAside(document, make(document), editor.hoverNamed);
    // The text it was written as is of the document before. It is written again from this one.
    const changed = { ...editor, sheet: null, ...editor.prefab === undefined ? null : { prefab: countVersion(editor.prefab, document, next, Date.now()) } };
    const [error, summary] = next === document ? [null, null] : await writeProject(id, { ...kept.project, document: next, editor: changed }, Date.now(), kept.summary.updatedAt);

    if (error !== null) {
      notify(t("prefab.nameCouldNotBeChangedMessage", { name: document.name, message: error.message }), { tone: EToastTone.ERROR });
    }

    if (summary !== null) {
      useProjectStore.getState().keep(summary, null);
    }

    return summary !== null;
  });
}

/**
 * @description
 * Give a prefab another name. A name with nothing in it is none, and the prefab keeps the one it has. Its copies keep the names their groups have.
 *
 * @param id - The id of the prefab
 * @param name - The new name, whose spaces around it do not count
 * @returns A promise that settles with whether it was given
 */
export async function renamePrefab(id: string, name: string): Promise<boolean> {
  const trimmed = name.trim();

  return trimmed !== "" && trimmed !== readPrefabs().get(id)?.document.name && changePrefab(id, t("prefab.manage.rename"), document => renameDocument(document, trimmed));
}

/**
 * @description
 * Put a prefab that was deleted back among those of the browser, where its copies know it again. One that is there again by now, as from a file, stays as it is.
 *
 * @param kept - The record of the prefab, as it went
 * @returns A promise that settles once it is there, or was said not to be
 */
async function bringBack(kept: IProjectRecord): Promise<void> {
  const [, now] = await readProjectRecord(kept.id);
  const [error, summary] = now === null ? await writeProjectRecord(kept) : [null, null];

  if (error !== null) {
    notify(t("prefab.nameCouldNotBeBroughtBackMessage", { name: kept.name, message: error.message }), { tone: EToastTone.ERROR });
  }
  else if (summary !== null) {
    useProjectStore.getState().keep(summary, null);
  }
}

/**
 * @description
 * Take a prefab nobody has open out of the browser, with a toast that offers to bring it back
 *
 * @param id - The id of the prefab
 * @returns A promise that settles with whether it is gone
 */
async function takeOut(id: string): Promise<boolean> {
  const [unread, kept] = await readProject(id);
  const [, raw] = await readProjectRecord(id);

  if (kept === null || raw === null) {
    notify(`${t("prefab.thePrefabCouldNotBeDeleted")} ${unread?.message ?? t("prefab.itIsNotInThisBrowserAnymore")}`, { tone: EToastTone.ERROR });

    return false;
  }

  if (!await askToDelete(kept.project)) {
    return false;
  }

  const error = await deleteInTurn(id);

  if (error !== null) {
    notify(t("prefab.nameCouldNotBeDeletedMessage", { name: raw.name, message: error.message }), { tone: EToastTone.ERROR });

    return false;
  }

  await deleteTie(id);

  // Its tab may be there without having been gone to since the window opened, and one that was closed is not to be opened again.
  if (useTabsStore.getState().tabs.some(tab => tab.id === id)) {
    await takeTabOut(id, false);
  }

  useTabsStore.getState().shelve(useTabsStore.getState().closed.filter(tab => tab.id !== id));
  keepTabs();

  const letGo = holdUntilGone(listProjectUses(kept.project));

  notify(t("prefab.deletedNameItsCopiesArePlainGroups", { name: raw.name }), { action: { label: t("prefab.manage.undo"), run: () => void bringBack(raw).finally(letGo) }, onExpire: letGo });

  return true;
}

/**
 * @description
 * Delete a prefab. Its copies stay where they are and follow nothing: each is a plain group, until the prefab is brought back or comes from a file again.
 * One that another window has is left to that, which would keep it again.
 *
 * @param id - The id of the prefab
 * @returns A promise that settles once it is deleted, or was not
 */
export async function removePrefab(id: string): Promise<void> {
  const work = findWork(id);

  if (work === null) {
    await withHeld(id, async () => takeOut(id));
  }
  else if (work.project.away === null) {
    await removeProject(id);
  }
  else {
    leaveToOther(id);
  }
}
