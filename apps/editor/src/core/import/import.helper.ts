import type { IReading } from "../types/reading.type.ts";

import { createDocument } from "@satd/model";
import { EVariableShape } from "@satd/pawn";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { toPlainName } from "../character/plain.helper.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { showProject, startProject } from "../project/session.helper.ts";
import { formatCount } from "../project/time.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";



/**
 * @description
 * Put the TextDraws that were read of some code in the document, as one step, and select them: over the ones it has,
 * or in place of them all. Each lands where the code puts it, whatever lies there, and keeps its name unless the document
 * has it already. What the code computed and what it keeps each in is remembered, so that an export writes it back.
 * A document that has nothing else is exported under the names of that code from then on, so that it goes back into the script it is from.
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

  const [next, ids] = insertTextDraws(replaces ? { ...document, textdraws: [], groups: [] } : document, reading.textdraws.map(found => found.textdraw));

  forgetTraces(ids);
  // It is remembered first: the project is looked at, to be kept, as soon as the document changes.
  useExportStore.getState().remember(Object.fromEntries(reading.textdraws.map((found, index) => [ids[index] ?? "", found.read])));

  if (next.textdraws.length === ids.length) {
    useExportStore.getState().setPawn({ variables: EVariableShape.SCRIPT });
  }

  change("Import from Pawn", () => next, null, ids);
  useImportStore.getState().clear();
  useDialogStore.getState().closeDialog();
  notify(replaces ? `Replaced the document with ${formatCount(ids.length)}` : `Imported ${formatCount(ids.length)}`);
}

/**
 * @description
 * Put the TextDraws that were read of some code in a project of their own, on a tab beside the others, and leave the one that was on as it is.
 * The project is called what the file of the code is, or what any new one is.
 *
 * @param reading - What was read
 */
export function importAsProject(reading: IReading): void {
  const { file } = useImportStore.getState();
  const name = toPlainName((file ?? "").replace(/\.[^.]*$/, ""));

  if (reading.textdraws.length === 0) {
    return;
  }

  if (name.trim() === "") {
    startProject();
  }
  else {
    showProject(createId(), createProject(createDocument({ name })));
  }

  importTextDraws(reading, false);
}
