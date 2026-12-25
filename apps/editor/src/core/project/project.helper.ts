import type { TResult } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import type { IProject } from "../types/project.type.ts";

import { isObject, tryCatchSync } from "@eoussama/core";
import { parseDocument } from "@satd/model";
import { PROJECT_VERSION } from "../consts/project.const.ts";



/**
 * @description
 * Keep of some ids the ones of the TextDraws a document has, in the order the document has them
 *
 * @param document - The document
 * @param ids - The ids to keep from
 * @returns The ids that are of TextDraws of the document, each once
 */
function keepIds(document: IDocument, ids: Iterable<string>): Array<string> {
  const kept = new Set(ids);

  return document.textdraws.filter(textdraw => kept.has(textdraw.id)).map(textdraw => textdraw.id);
}

/**
 * @description
 * Read a list of ids from a value that is not trusted, leaving out whatever in it is not a string
 *
 * @param value - The value to read
 * @returns The ids, none if the value is not a list
 */
function readIds(value: unknown): Array<string> {
  return Array.isArray(value) ? value.filter((id: unknown): id is string => typeof id === "string") : [];
}

/**
 * @description
 * Make a project of a document and what the editor keeps beside it.
 * The id of a TextDraw the document does not have is left out, so a project never speaks of what is gone.
 *
 * @param document - The document
 * @param hidden - The ids of the TextDraws that are hidden in the editor
 * @param locked - The ids of the TextDraws that are locked in the editor
 * @returns The project, in the current version of the format
 */
export function createProject(document: IDocument, hidden: Iterable<string> = [], locked: Iterable<string> = []): IProject {
  return {
    version: PROJECT_VERSION,
    document,
    editor: { hidden: keepIds(document, hidden), locked: keepIds(document, locked) },
  };
}

/**
 * @description
 * Write a project as the JSON text the editor saves, indented by two spaces
 *
 * @param project - The project to write
 * @returns The JSON text of the project
 */
export function serializeProject(project: IProject): string {
  return JSON.stringify(project, null, 2);
}

/**
 * @description
 * Read a project from the JSON text the editor saves. The text is not trusted.
 * Its document is read by the model, which says everything wrong with it, and a project whose document cannot be read is not read.
 * What the editor keeps beside the document is read leniently: whatever of it is missing or is not what the format expects
 * is taken as nothing hidden and nothing locked, since none of it is worth refusing a project for.
 *
 * @param text - The JSON text to read
 * @returns The project, or an error that says why the text is not one
 */
export function parseProject(text: string): TResult<Error, IProject> {
  const [error, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  if (error !== null || !isObject(value)) {
    return [new Error("The project cannot be read. expected a JSON object"), null];
  }

  if (value.version !== PROJECT_VERSION) {
    return [new Error(`The project cannot be read. version: expected ${PROJECT_VERSION}`), null];
  }

  // The model reads a document from text alone, so the part of the project that is the document is written out again for it.
  const [problem, document] = parseDocument(JSON.stringify(value.document ?? null));

  if (problem !== null) {
    return [problem, null];
  }

  const editor = isObject(value.editor) ? value.editor : {};

  return [null, createProject(document, readIds(editor.hidden), readIds(editor.locked))];
}
