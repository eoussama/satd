import type { IReading } from "../types/reading.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { formatCount } from "../project/time.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Put the TextDraws that were read of some code in the document, as one step, and select them: over the ones it has,
 * or in place of them all. Each lands where the code puts it, whatever lies there, and keeps its name unless the document
 * has it already. What the code computed is remembered for each, so that an export writes it back.
 * The code is let go of then, and the dialog it was read in closes.
 *
 * @param reading - What was read
 * @param replaces - Whether they take the place of every TextDraw the document has
 */
export function importTextDraws(reading: IReading, replaces: boolean): void {
  const { history, change } = useDocumentStore.getState();
  const document = history.present.state;

  if (reading.textdraws.length === 0) {
    return;
  }

  const [next, ids] = insertTextDraws(replaces ? { ...document, textdraws: [] } : document, reading.textdraws.map(found => found.textdraw));

  forgetTraces(ids);
  // It is remembered first: the project is looked at, to be kept, as soon as the document changes.
  useExportStore.getState().remember(Object.fromEntries(reading.textdraws.map((found, index) => [ids[index] ?? "", found.read])));
  change("Import from Pawn", () => next, null, ids);
  useImportStore.getState().clear();
  useDialogStore.getState().closeDialog();
  notify(replaces ? `Replaced the document with ${formatCount(ids.length)}` : `Imported ${formatCount(ids.length)}`);
}
