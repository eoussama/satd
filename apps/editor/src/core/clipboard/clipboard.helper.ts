import type { TNullable, TResult } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import { isObject, tryCatch, tryCatchSync } from "@eoussama/core";
import { createDocument, parseDocument } from "@satd/model";
import { getBounds, roundToStep } from "@satd/snap";
import { screenToWorld } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { removeTextDraws } from "../document/document.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { shiftTextDraw } from "../move/move.helper.ts";
import { createProject, parseProject, serializeProject } from "../project/project.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { findFreeName } from "../textdraw/name.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { readStep } from "../tool/subject.helper.ts";
import { createId } from "../utils/id.ts";
import { worldToCanvas, worldToCanvasRect } from "../view/units.helper.ts";



/**
 * @description
 * What was copied last in this tab, which is what is pasted when the browser does not hand over its clipboard, or null when nothing was
 */
let copied: TNullable<string> = null;

/**
 * @description
 * Whether the clipboard of the browser has what was copied last in this tab. It takes a moment to get there,
 * in which a quick hand has pasted already, and it never does when the browser does not let the editor write to it.
 */
let isWritten = true;

/**
 * @description
 * Read TextDraws from a text of the clipboard: a project, which is what copying writes and what a project file holds,
 * or a document alone
 *
 * @param text - The text
 * @returns The TextDraws, none when the text is neither, or an error that says why one that is cannot be read,
 * as a project of another version cannot
 */
export function readTextDraws(text: string): TResult<Error, ReadonlyArray<ITextDraw>> {
  const [, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  if (isObject(value) && "document" in value) {
    const [error, project] = parseProject(text);

    return error === null ? [null, project.document.textdraws] : [error, null];
  }

  if (isObject(value) && "textdraws" in value) {
    const [error, document] = parseDocument(text);

    return error === null ? [null, document.textdraws] : [error, null];
  }

  return [null, []];
}

/**
 * @description
 * Copy the selected TextDraws to the clipboard, as a project that holds them and nothing else, in the very format a project
 * is saved in. So they can be pasted in another tab of the editor, and a text editor that is given them has a project file.
 * What is copied is kept in this tab too, for a browser that does not let the editor write to its clipboard.
 *
 * @returns A promise that settles once the clipboard has them, or the user was told that it does not
 */
export async function copySelection(): Promise<void> {
  const { history, selection } = useDocumentStore.getState();
  const selected = new Set(selection);
  const { name, textdraws } = history.present.state;
  const document = createDocument({ name, textdraws: textdraws.filter(textdraw => selected.has(textdraw.id)) });
  const text = serializeProject(createProject(document, { screen: useViewStore.getState().screen }));

  copied = text;
  isWritten = false;

  const [error] = await tryCatch<Error, void>(async () => navigator.clipboard.writeText(text));

  if (error === null) {
    // Something else may have been copied by the time this is written, which is still on its way then.
    isWritten = copied === text;
  }
  else {
    notify("The browser did not let the editor write to the clipboard. What was copied can be pasted in this tab.", { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Copy the selected TextDraws to the clipboard and take them out of the document, as one step
 *
 * @returns A promise that settles once the clipboard has them, or the user was told that it does not
 */
export async function cutSelection(): Promise<void> {
  const { selection, change } = useDocumentStore.getState();
  const copying = copySelection();

  change("Cut", document => removeTextDraws(document, selection));

  return copying;
}

/**
 * @description
 * Tell the place of the canvas a paste goes to: where its menu was opened, or where the pointer is
 *
 * @returns The place, in canvas units, or null while the pointer is not over the canvas
 */
export function readPastePlace(): TNullable<IPoint> {
  const place = useToolStore.getState().menu ?? useCursorStore.getState().position;
  const { camera, screen } = useViewStore.getState();

  return place === null ? null : worldToCanvas(screenToWorld(camera, place), screen);
}

/**
 * @description
 * Tell how far to move some TextDraws for the middle of what the game draws of them to be at a place.
 * The first of them lands on a round position while positions are rounded, and the others keep their distance from it.
 *
 * @param textdraws - The TextDraws, at least one
 * @param place - The place, in canvas units
 * @returns How far to move them, in canvas units
 */
function toPlace(textdraws: ReadonlyArray<ITextDraw>, place: IPoint): IPoint {
  const layout = readScreenLayout();
  const bounds = getBounds(textdraws.map(textdraw => getTextDrawBounds(textdraw, layout)));
  const [first] = textdraws;
  const step = readStep() ?? 0;

  if (bounds === null || first === undefined) {
    return { x: 0, y: 0 };
  }

  const { x, y, width, height } = worldToCanvasRect(bounds, layout.screen);

  return {
    x: roundToStep(first.position.x + place.x - x - width / 2, step) - first.position.x,
    y: roundToStep(first.position.y + place.y - y - height / 2, step) - first.position.y,
  };
}

/**
 * @description
 * Add TextDraws to a document as new ones, over the others of their scope and in the order they have, each with an id of its own.
 * A name is kept unless the document has it already, as it does when what was cut is put back.
 *
 * @param document - The document
 * @param textdraws - The TextDraws, where they go
 * @returns The document with them, and their ids
 */
function insert(document: IDocument, textdraws: ReadonlyArray<ITextDraw>): readonly [document: IDocument, ids: ReadonlyArray<string>] {
  const names = new Set(document.textdraws.map(textdraw => textdraw.name));
  const skips = new Map<string, number>();

  const added = textdraws.map((textdraw) => {
    const name = names.has(textdraw.name) ? findFreeName(names, textdraw.name, skips) : textdraw.name;

    names.add(name);

    return { ...textdraw, id: createId(), name };
  });

  return [{ ...document, textdraws: [...document.textdraws, ...added] }, added.map(textdraw => textdraw.id)];
}

/**
 * @description
 * Paste the TextDraws a text of the clipboard holds, as one step, and select them.
 * They go with their middle to a place when there is one, and where they were copied otherwise.
 * Either way they are moved on a little for as long as one of them would lie right on a TextDraw that is there.
 * What was copied last in this tab is pasted in place of the text when the clipboard does not have it.
 *
 * @param clipboard - The text the clipboard holds
 * @param place - The place, in canvas units, or null for where they were copied
 */
export function pasteText(clipboard: string, place: TNullable<IPoint>): void {
  const [error, textdraws] = readTextDraws(isWritten ? clipboard : copied ?? clipboard);
  const { history, change } = useDocumentStore.getState();
  const document = history.present.state;

  if (error !== null) {
    notify(`The TextDraws on the clipboard could not be pasted. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  if (textdraws.length === 0) {
    notify("There are no TextDraws on the clipboard.");

    return;
  }

  const offset = place === null ? { x: 0, y: 0 } : toPlace(textdraws, place);
  const moved = textdraws.map(textdraw => shiftTextDraw(textdraw, offset));
  const free = findFreeOffset(document.textdraws.map(textdraw => textdraw.position), moved.map(textdraw => textdraw.position), 0);
  const [next, ids] = insert(document, moved.map(textdraw => shiftTextDraw(textdraw, free)));

  change("Paste", () => next, null, ids);
}

/**
 * @description
 * Paste what the clipboard holds, for a paste that is asked for from a menu. The browser may ask the user whether the editor
 * can read the clipboard, and what was copied last in this tab is pasted when it cannot.
 *
 * @returns A promise that settles once it is pasted
 */
export async function pasteFromClipboard(): Promise<void> {
  const place = readPastePlace();
  const [, text] = await tryCatch<Error, string>(async () => navigator.clipboard.readText());

  pasteText(text ?? copied ?? "", place);
}
