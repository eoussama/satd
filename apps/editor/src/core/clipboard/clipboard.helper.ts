import type { TNullable, TResult } from "@eoussama/core";
import type { IShortcut } from "@satd/keymap";
import type { IDocument, ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { IExportSettings } from "../types/export.type.ts";

import { isObject, tryCatch } from "@eoussama/core";
import { formatShortcut } from "@satd/keymap";
import { createDocument, getMemberDepth, listGroupsAround, toMembers } from "@satd/model";
import { shiftCopies, trackCopies } from "@satd/prefab";
import { getBounds, roundToStep } from "@satd/snap";
import { screenToWorld } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { insertTextDraws, removeTextDraws } from "../document/document.helper.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { copyTraces } from "../document/trace.helper.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { parseJson } from "../file/json.helper.ts";
import { readEntered } from "../group/entered.helper.ts";
import { openScriptText } from "../import/source.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { shiftTextDraw } from "../move/move.helper.ts";
import { createProject, readDocumentValue, readProjectValue, serializeProject } from "../project/project.helper.ts";
import { takeSheetText } from "../sheet/open.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { readStep } from "../tool/subject.helper.ts";
import { getPlatform } from "../utils/platform.ts";
import { worldToCanvas, worldToCanvasRect } from "../view/units.helper.ts";



/**
 * @description
 * What was copied in this tab
 */
interface ICopied {

  /**
   * @description
   * The text that went to the clipboard
   */
  readonly text: string;

  /**
   * @description
   * The id of the project it was copied from
   */
  readonly project: string;

  /**
   * @description
   * What was remembered of the code the TextDraws of that project were imported from. It is no part of the text:
   * what a script computes means something in that script alone, which another project is not exported as.
   */
  readonly read: IExportSettings["read"];
}

/**
 * @description
 * The keys every browser pastes with by itself
 */
const PASTE_KEYS: IShortcut = { mod: true, alt: false, shift: false, key: "v" };

/**
 * @description
 * What is copied and pasted of a document: TextDraws, and the groups that go with them
 */
type TContent = Pick<IDocument, "groups" | "textdraws">;

/**
 * @description
 * What a text holds that has nothing to paste
 */
const NOTHING: TContent = { groups: [], textdraws: [] };

/**
 * @description
 * What was copied last in this tab, which is what is pasted when the browser does not hand over its clipboard, or null when nothing was
 */
let copied: TNullable<ICopied> = null;

/**
 * @description
 * Whether the clipboard of the browser has what was copied last in this tab. It takes a moment to get there,
 * in which a quick hand has pasted already, and it never does when the browser does not let the editor write to it.
 */
let isWritten = true;

/**
 * @description
 * What a browser calls the error of a clipboard it does not let the editor read
 */
const REFUSED = "NotAllowedError";

/**
 * @description
 * Read TextDraws and their groups from a text of the clipboard: a project, which is what copying writes and what a project file holds,
 * or a document alone
 *
 * @param text - The text
 * @returns The TextDraws and the groups, none when the text is neither, or an error that says why one that is cannot be read,
 * as a project of another version cannot
 */
export function readTextDraws(text: string): TResult<Error, TContent> {
  const [, value] = parseJson(text);

  if (isObject(value) && "document" in value) {
    const [error, project] = readProjectValue(value);

    return error === null ? [null, project.document] : [error, null];
  }

  if (isObject(value) && "textdraws" in value) {
    const [error, document] = readDocumentValue(value);

    return error === null ? [null, document] : [error, null];
  }

  return [null, NOTHING];
}

/**
 * @description
 * Copy the selected TextDraws to the clipboard, as a project that holds them and nothing else, in the very format a project
 * is saved in. A group that is selected as one is copied as one. A TextDraw that is copied out of a group is in none. So they can be pasted in another tab of the editor, and a text editor that is given them has a project file.
 * What is copied is kept in this tab too, for a browser that does not let the editor write to its clipboard.
 *
 * @param ids - The ids of the ones to copy, all that are selected unless given
 * @returns A promise that settles once the clipboard has them, or the user was told that it does not
 */
export async function copySelection(ids: ReadonlyArray<string> = useDocumentStore.getState().selection): Promise<void> {
  const { history, selectedGroups } = useDocumentStore.getState();
  const { groups, name, textdraws } = history.present.state;
  const selected = new Set(ids);
  const whole = new Set(selectedGroups);

  // What is in a group that is not copied is in none, and a group with nothing of it left is none.
  // What stays of a copy of a prefab, as what is locked does when it is cut, was taken out of the one that is pasted.
  const document = trackCopies(history.present.state, createDocument({
    name,
    textdraws: textdraws.filter(textdraw => selected.has(textdraw.id)),
    groups: whole.size === 0 ? [] : groups.filter(({ id }) => listGroupsAround({ groups }, id).some(around => whole.has(around))),
  }));
  const text = serializeProject(createProject(document, { screen: useViewStore.getState().screen }));

  copied = { text, project: useProjectStore.getState().id, read: useExportStore.getState().settings.read };
  isWritten = false;

  const [error] = await tryCatch<Error, void>(async () => navigator.clipboard.writeText(text));

  if (error === null) {
    // Something else may have been copied by the time this is written, which is still on its way then.
    isWritten = copied.text === text;
  }
  else {
    notify("The browser did not let the editor write to the clipboard. What was copied can be pasted in this tab.", { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Copy the selected TextDraws to the clipboard and take them out of the document, as one step. One that is locked stays,
 * and is not on the clipboard either: what is pasted is what was taken out.
 *
 * @returns A promise that settles once the clipboard has them, or the user was told that it does not
 */
export async function cutSelection(): Promise<void> {
  const ids = readUnlocked();
  const copying = copySelection(ids);

  useDocumentStore.getState().change("Cut", document => removeTextDraws(document, ids));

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
 * Add what was on the clipboard to the document, as one step, and select it. It goes over everything else, or into the group that was gone into,
 * over what is in there.
 *
 * @param content - The TextDraws, at least one, and their groups
 * @param text - The text they were read from
 * @param place - The place their middle goes to, in canvas units, or null for where they were copied
 */
function insertPasted(content: TContent, text: string, place: TNullable<IPoint>): void {
  const { groups, textdraws } = content;
  const { history, change } = useDocumentStore.getState();
  const document = history.present.state;
  const offset = place === null ? { x: 0, y: 0 } : toPlace(textdraws, place);
  const moved = textdraws.map(textdraw => shiftTextDraw(textdraw, offset));
  const free = findFreeOffset(document.textdraws.map(textdraw => textdraw.position), moved.map(textdraw => textdraw.position), 0);
  const [next, ids, pasted] = insertTextDraws(document, moved.map(textdraw => shiftTextDraw(textdraw, free)), shiftCopies(groups, { x: offset.x + free.x, y: offset.y + free.y }), readEntered(getMemberDepth(toMembers(content))));
  const made = new Map(next.textdraws.map(textdraw => [textdraw.id, textdraw]));
  const isOwn = copied !== null && copied.text === text && copied.project === useProjectStore.getState().id;

  copyTraces(ids.flatMap(id => made.get(id) ?? []), textdraws.map(textdraw => textdraw.id), isOwn && copied !== null ? copied.read : {});
  change("Paste", () => next, null, ids, pasted);
}

/**
 * @description
 * Paste a text of the clipboard that holds no TextDraws as they are copied on the canvas: Pawn code that creates some is shown in the dialog
 * that imports, and the ones of the text of a document are added where they were written, since a screen that was written is one of places.
 * The user is told of any other text, and of a text of which something could not be read. What reads the text may still have to be loaded:
 * nothing is pasted into another project that was gone to until then.
 *
 * @param text - The text
 * @returns A promise that settles once it is pasted, or the user was told why it is not
 */
async function pasteWritten(text: string): Promise<void> {
  const { id } = useProjectStore.getState();
  const isTaken = await openScriptText(text) || await takeSheetText(text, ({ isPartial, ...content }) => {
    if (useProjectStore.getState().id !== id) {
      notify("Nothing was pasted. Another project was gone to before the text was read.");

      return;
    }

    insertPasted(content, text, null);

    if (isPartial) {
      notify("Some of the text could not be read. Paste it in the Text panel to see what is wrong with it.");
    }
  });

  if (!isTaken) {
    notify("There are no TextDraws on the clipboard.");
  }
}

/**
 * @description
 * Paste the TextDraws a text of the clipboard holds, as one step, and select them, each group among them as one.
 * They go with their middle to a place when there is one, and where they were copied otherwise.
 * Either way they are moved on a little for as long as one of them would lie right on a TextDraw that is there.
 * What was copied last in this tab is pasted in place of the text when the clipboard does not have it.
 * Pasted in the project they were copied from, they have what their code computed as far as it is still true of them.
 * What was written, as Pawn code or as the text of a document, is taken for what it is.
 *
 * @param clipboard - The text the clipboard holds
 * @param place - The place, in canvas units, or null for where they were copied
 */
export function pasteText(clipboard: string, place: TNullable<IPoint>): void {
  const text = isWritten ? clipboard : copied?.text ?? clipboard;
  const [error, content] = readTextDraws(text);

  if (error !== null) {
    notify(`The TextDraws on the clipboard could not be pasted. ${error.message}`, { tone: EToastTone.ERROR });

    return;
  }

  if (content.textdraws.length === 0) {
    void pasteWritten(text);

    return;
  }

  insertPasted(content, text, place);
}

/**
 * @description
 * Check if the browser asks for itself, each time, whether the editor can read the clipboard. Safari and Firefox do, with a button at the pointer,
 * and only for what was copied elsewhere. They know no permission for it, which the others do.
 *
 * @returns A promise that settles with true if it does, and with false otherwise
 */
async function asksEachTime(): Promise<boolean> {
  const [unknown] = await tryCatch<Error, PermissionStatus>(async () => navigator.permissions.query({ name: "clipboard-read" as PermissionName }));

  return unknown !== null;
}

/**
 * @description
 * Paste what the clipboard holds, for a paste that is asked for from a menu. The browser may ask the user whether the editor
 * can read the clipboard. Nothing is pasted for whoever leaves the button it asks with. Where it lets nobody read it,
 * what was copied last in this tab is pasted, and the user is told of the keys that need no leave when nothing was.
 * What it did not let the editor write is pasted without asking for what is there in its place.
 *
 * @returns A promise that settles once it is pasted
 */
export async function pasteFromClipboard(): Promise<void> {
  const place = readPastePlace();
  const [refused, text] = isWritten ? await tryCatch<Error, string>(async () => navigator.clipboard.readText()) : [null, ""];

  if (refused?.name === REFUSED && await asksEachTime()) {
    return;
  }

  if (refused === null) {
    pasteText(text, place);
  }
  else if (copied === null) {
    notify(`The browser does not let SATD read the clipboard. Paste with ${formatShortcut(PASTE_KEYS, getPlatform())}.`, { tone: EToastTone.ERROR });
  }
  else {
    pasteText(copied.text, place);
  }
}
