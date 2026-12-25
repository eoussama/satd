import { isNil } from "@eoussama/core";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";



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
