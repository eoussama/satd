import type { TNullable, TResult } from "@eoussama/core";
import type { IDocument, TColor } from "@satd/model";
import type { IPrefabMark } from "@satd/prefab";
import type { ICamera, ISize } from "@satd/viewport";

import type { IBackground } from "../types/background.type.ts";
import type { IExportSettings } from "../types/export.type.ts";
import type { IEditorInit, IProject } from "../types/project.type.ts";

import { isObject } from "@eoussama/core";
import { DOCUMENT_VERSION, getNamedColor, readDocument, readNamedColor, toWrittenDocument } from "@satd/model";
import { createCamera } from "@satd/viewport";
import { PREFAB_REACH } from "../consts/prefab.const.ts";
import { CAMERA_REACH, PROJECT_VERSION } from "../consts/project.const.ts";
import { SCENE_NAME_MAX } from "../consts/scene.const.ts";
import { MADE_NEWER } from "../consts/version.const.ts";
import { readCustomEntries } from "../custom/entry.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { isDefaultExportSettings, readExportSettings } from "../export/settings.helper.ts";
import { parseJson } from "../file/json.helper.ts";
import { readGuides, setGuides, toSavedGuides } from "../guide/keep.helper.ts";
import { isNewer } from "../utils/version.ts";
import { clampScreen } from "../view/screen.helper.ts";



/**
 * @description
 * What is said of a text no project is read from
 */
const NO_PROJECT = "There is no SATD project in it, or a part of it is missing.";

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
 * Check if a value is a number JSON can write: one that is neither infinite nor not a number
 *
 * @param value - The value to check
 * @returns True if it is a finite number, false otherwise
 */
function isFinite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * @description
 * Read a target screen from a value that is not trusted, at a size a screen can have
 *
 * @param value - The value to read
 * @returns The screen, or null if the value is not a width and a height in numbers
 */
function readScreen(value: unknown): TNullable<ISize> {
  return isObject(value) && isFinite(value.width) && isFinite(value.height) ? clampScreen({ width: value.width, height: value.height }) : null;
}

/**
 * @description
 * Read a camera from a value that is not trusted, with its zoom within the limits of the zoom
 *
 * @param value - The value to read
 * @returns The camera, or null if the value is not a place and a zoom in numbers, or is a place farther than a camera gets
 */
function readCamera(value: unknown): TNullable<ICamera> {
  if (!isObject(value) || !isFinite(value.x) || !isFinite(value.y) || !isFinite(value.zoom)) {
    return null;
  }

  return Math.abs(value.x) <= CAMERA_REACH && Math.abs(value.y) <= CAMERA_REACH ? createCamera({ x: value.x, y: value.y, zoom: value.zoom }) : null;
}

/**
 * @description
 * Check if a value is a color, as the model writes one: a whole number of 32 bits
 *
 * @param value - The value to check
 * @returns True if it is one, false otherwise
 */
function isColor(value: unknown): value is TColor {
  return isFinite(value) && Number.isInteger(value) && value >= 0 && value <= 0xFFFFFFFF;
}

/**
 * @description
 * Read what the game's screen shows behind the TextDraws from a value that is not trusted
 *
 * @param value - The value to read
 * @returns What the screen shows, or null if the value does not say one of the things a screen can show with a color.
 * The name of a picture is taken as it is: a later version of the editor may have one this version does not.
 */
function readBackground(value: unknown): TNullable<IBackground> {
  const kinds: ReadonlyArray<unknown> = Object.values(EBackground);

  if (!isObject(value) || !kinds.includes(value.kind) || !isColor(value.color)) {
    return null;
  }

  const kind = Object.values(EBackground).find(known => known === value.kind) ?? EBackground.BLACK;
  const scene = typeof value.scene === "string" && value.scene !== "" && value.scene.length <= SCENE_NAME_MAX ? { scene: value.scene } : {};

  return { kind, color: value.color, ...scene };
}

/**
 * @description
 * Read what is kept of the prefab a project is from a value that is not trusted. A version nothing can be counted on from is none:
 * the copies would never follow what is changed after it. A corner that is too far out is taken as far out as one can be.
 *
 * @param value - The value to read
 * @returns What is kept of it, or null for a project that is none
 */
function readPrefabMark(value: unknown): TNullable<IPrefabMark> {
  if (!isObject(value) || !isFinite(value.version) || !Number.isSafeInteger(value.version + 1) || !isObject(value.origin) || !isFinite(value.origin.x) || !isFinite(value.origin.y)) {
    return null;
  }

  const { origin: { x, y }, shaped, version } = value;
  const reach = (place: number): number => Math.max(-PREFAB_REACH, Math.min(PREFAB_REACH, place));

  return { version, shaped: isFinite(shaped) ? Math.min(shaped, version) : version, origin: { x: reach(x), y: reach(y) } };
}

/**
 * @description
 * Tell what a project says of how it is exported: nothing when it is exported as any new one is.
 * What was read of imported code is kept only for the TextDraws the document has.
 *
 * @param document - The document
 * @param settings - How the project is exported, or null when that is not known
 * @returns What the project says, or null when it has nothing to say
 */
function toSaidExport(document: IDocument, settings: TNullable<IExportSettings>): TNullable<IExportSettings> {
  if (settings === null) {
    return null;
  }

  const read = new Map(Object.entries(settings.read));
  const kept = document.textdraws.flatMap(({ id }) => {
    const textdraw = read.get(id);

    return textdraw === undefined ? [] : [[id, textdraw] as const];
  });
  const said = { ...settings, read: Object.fromEntries(kept) };

  return isDefaultExportSettings(said) ? null : said;
}

/**
 * @description
 * Make a project of a document and what the editor keeps beside it.
 * The id of a TextDraw the document does not have is left out, so a project never speaks of what is gone.
 * The guides are those of the document, which has them wherever it goes.
 * What the hover color follows is left out where that comes to another color in the document, or to none: the color counts, and never what it is said to follow.
 *
 * @param document - The document
 * @param editor - What the editor keeps beside it: what is hidden and locked, the target screen, the camera,
 * what the screen shows behind the TextDraws, the color what a player points at takes, the custom models, how the project is exported,
 * the text it is written as, and what is kept of the prefab it is
 * @returns The project, in the current version of the format
 */
export function createProject(document: IDocument, editor: IEditorInit = {}): IProject {
  const { hidden = [], locked = [], screen = null, camera = null, background = null, hoverColor = null, hoverNamed = null, customs = [], export: exported = null, sheet = null, prefab = null } = editor;
  const guides = toSavedGuides(document);

  return {
    version: PROJECT_VERSION,
    document,
    editor: {
      hidden: keepIds(document, hidden),
      locked: keepIds(document, locked),
      screen,
      camera,
      background,
      hoverColor,
      ...hoverNamed === null || hoverColor === null || getNamedColor(document.palettes, hoverNamed) !== hoverColor ? null : { hoverNamed },
      customs,
      export: toSaidExport(document, exported),
      sheet,
      ...guides === undefined ? null : { guides },
      ...prefab === null ? null : { prefab },
    },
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
  return JSON.stringify({ ...project, document: toWrittenDocument(project.document) }, null, 2);
}

/**
 * @description
 * Read a document from a value that is not trusted. The model reads it, and what is wrong with it is said for who opens it
 * and not for who writes a reader: the first problem with its place is enough to find the damage, and the others are counted.
 *
 * @param value - The value to read
 * @param none - What is said of a value that is none, which speaks of a project unless given
 * @returns The document, or an error that says why the value is not one
 */
export function readDocumentValue(value: unknown, none: string = NO_PROJECT): TResult<Error, IDocument> {
  const [error, document] = readDocument(value);

  if (error === null) {
    return [null, document];
  }

  const [first, ...others] = error.problems;

  if (isObject(value) && isNewer(value.version, DOCUMENT_VERSION)) {
    return [new Error(MADE_NEWER), null];
  }

  return [first.path === ""
    ? new Error(none)
    : new Error(`A part of it is not as SATD writes it (${first.path}: ${first.message}${others.length === 0 ? "" : `, and ${others.length} more`}).`), null];
}

/**
 * @description
 * Read a project from a value that is already read, such as what JSON.parse gives of the text the editor saves.
 * The value is not trusted. Its document is read by the model, which says everything wrong with it,
 * and a project whose document cannot be read is not read.
 * What the editor keeps beside the document is read leniently: whatever of it is missing or is not what the format expects
 * is taken as nothing hidden, nothing locked, no screen, no camera, no background, no hover color, no custom model,
 * nothing said of how it is exported, no text, no guides and no prefab, since none of it is worth refusing a project for.
 *
 * @param value - The value to read
 * @param none - What is said of a value that is none, which speaks of a project unless given
 * @returns The project, or an error that says why the value is not one
 */
export function readProjectValue(value: unknown, none: string = NO_PROJECT): TResult<Error, IProject> {
  if (!isObject(value)) {
    return [new Error(none), null];
  }

  if (value.version !== PROJECT_VERSION) {
    return [new Error("document" in value && isNewer(value.version, PROJECT_VERSION) ? MADE_NEWER : none), null];
  }

  const [problem, document] = readDocumentValue(value.document, none);

  if (problem !== null) {
    return [problem, null];
  }

  const editor = isObject(value.editor) ? value.editor : {};

  setGuides(document, readGuides(editor.guides));

  return [null, createProject(document, {
    hidden: readIds(editor.hidden),
    locked: readIds(editor.locked),
    screen: readScreen(editor.screen),
    camera: readCamera(editor.camera),
    background: readBackground(editor.background),
    hoverColor: isColor(editor.hoverColor) ? editor.hoverColor : null,
    hoverNamed: readNamedColor(editor.hoverNamed),
    customs: readCustomEntries(editor.customs),
    export: readExportSettings(editor.export),
    sheet: typeof editor.sheet === "string" ? editor.sheet.replaceAll(/\r\n?/g, "\n") : null,
    prefab: readPrefabMark(editor.prefab),
  })];
}

/**
 * @description
 * Read a project from the JSON text the editor saves.
 * The text is not trusted: it has to be JSON, and what it holds is read as readProjectValue reads a value.
 *
 * @param text - The JSON text to read
 * @returns The project, or an error that says why the text is not one
 */
export function parseProject(text: string): TResult<Error, IProject> {
  const [, value] = parseJson(text);

  return readProjectValue(value);
}
