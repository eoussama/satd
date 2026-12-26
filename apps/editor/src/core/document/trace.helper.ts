import type { ITextDraw } from "@satd/model";

import type { IExportSettings } from "../types/export.type.ts";

import { isNil } from "@eoussama/core";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { toCopiedRead } from "../export/options.helper.ts";



/**
 * @description
 * Let go of what the editor keeps beside the document under some ids: whether a TextDraw is hidden or locked, and what
 * its code had when it was imported. It is done for TextDraws that are about to be made: one that is deleted leaves all of it behind,
 * in case the deletion is undone, and a new one that gets its name gets its id too. The new one is shown, free, and of no code.
 *
 * @param ids - The ids the new TextDraws get
 */
export function forgetTraces(ids: ReadonlyArray<string>): void {
  const { setHidden, setLocked } = useDocumentStore.getState();

  setHidden(ids, false);
  setLocked(ids, false);
  useExportStore.getState().forget(ids);
}

/**
 * @description
 * Have TextDraws that go on under other ids keep what the editor keeps beside the document: whether each is hidden or locked,
 * and what its code had when it was imported. The old ids keep it as well, for when what gave them the new ones is undone,
 * unless another TextDraw goes on under one of them.
 *
 * @param pairs - Each new id, by the old one
 */
export function carryTraces(pairs: ReadonlyMap<string, string>): void {
  const { hidden, locked, setHidden, setLocked } = useDocumentStore.getState();
  const { settings, remember } = useExportStore.getState();
  const moved = [...pairs].filter(([before, after]) => before !== after);
  const listNew = (ids: ReadonlySet<string>, has: boolean) => moved.filter(([before]) => ids.has(before) === has).map(([, after]) => after);

  const read = moved.flatMap(([before, after]) => {
    const kept = Object.hasOwn(settings.read, before) ? settings.read[before] : null;

    return isNil(kept) ? [] : [[after, kept] as const];
  });

  setHidden(listNew(hidden, false), false);
  setHidden(listNew(hidden, true), true);
  setLocked(listNew(locked, false), false);
  setLocked(listNew(locked, true), true);
  remember(Object.fromEntries(read));
}

/**
 * @description
 * Start what the editor keeps beside the document for copies of TextDraws that are about to be made: each is shown and free, whatever the original is,
 * and what the code of the original had when it was imported goes on with it, as far as it is true of the copy.
 * So an export writes a color or a text the code computed back for both.
 *
 * @param copies - The copies, as they are made
 * @param sources - The ids of the TextDraws they are copies of, in the order of the copies
 * @param read - What is remembered of imported code, by the ids of the originals: what the project remembers unless given
 */
export function copyTraces(copies: ReadonlyArray<ITextDraw>, sources: ReadonlyArray<string>, read: IExportSettings["read"] = useExportStore.getState().settings.read): void {
  const kept = copies.flatMap((copy, index) => {
    const source = sources[index] ?? "";

    return Object.hasOwn(read, source) && read[source] !== undefined ? [[copy.id, toCopiedRead(copy, read[source])] as const] : [];
  });

  forgetTraces(copies.map(copy => copy.id));
  useExportStore.getState().remember(Object.fromEntries(kept));
}
