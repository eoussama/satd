import type { TNullable, TResult } from "@eoussama/core";
import type { ISize } from "@satd/viewport";

import type { IFiledProject, IProject } from "../types/project.type.ts";

import { isObject, tryCatchSync } from "@eoussama/core";
import { hashBytes } from "@satd/game";
import { readDocument, serializeDocument, toWrittenDocument } from "@satd/model";
import { useSettingsStore } from "../../state/settings.state.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { LATEST_VERSION } from "../consts/prefab.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { readProjectValue, toWrittenEditor } from "./project.helper.ts";



/**
 * @description
 * What the id of a project looks like in a file. The file is not trusted, and the id becomes a key the browser keeps things under.
 */
const ID = /^[\w-]{1,64}$/;

/**
 * @description
 * Tell what a file has of a project: the project, with its id, which tells later which project of the browser the file is of,
 * and with each number of its document as the decimal a person would write
 *
 * @param project - The project
 * @param id - The id of the project, or null for one that is of no project of the browser
 * @returns What is written of it
 */
export function toFileValue(project: IProject, id: TNullable<string>): object {
  const { version, ...rest } = project;
  const document: unknown = JSON.parse(serializeDocument(project.document));

  return { version, ...(id === null ? {} : { id }), ...rest, document, editor: toWrittenEditor(project.editor) };
}

/**
 * @description
 * Write a project as the text of a project file
 *
 * @param project - The project
 * @param id - The id of the project, or null for one that is of no project of the browser
 * @returns The JSON text of the file, indented by two spaces
 */
export function serializeFile(project: IProject, id: TNullable<string>): string {
  return JSON.stringify(toFileValue(project, id), null, 2);
}

/**
 * @description
 * Read what a file has of a project. It is not trusted: the project in it is read as readProjectValue reads one,
 * and an id that is none is taken as not being there, as in a file that was written by hand. So is what it says of a prefab in a version that is no time.
 *
 * @param value - What the file has
 * @param none - What is said where that is no project, which speaks of one unless given
 * @returns The project with the id the file says it has, or an error that says why it is none
 */
export function parseFileValue(value: unknown, none?: string): TResult<Error, IFiledProject> {
  const [error, project] = readProjectValue(value, none);

  if (error !== null) {
    return [error, null];
  }

  const id = isObject(value) && typeof value.id === "string" && ID.test(value.id) ? value.id : null;
  const { prefab, ...editor } = project.editor;
  const isTimed = prefab === undefined || (prefab.version >= 0 && prefab.version <= LATEST_VERSION);

  return [null, { id, project: isTimed ? project : { ...project, editor } }];
}

/**
 * @description
 * Read the text of a project file, which is not trusted
 *
 * @param text - The text of the file
 * @returns The project with the id the file says it has, or an error that says why the file is not one
 */
export function parseFile(text: string): TResult<Error, IFiledProject> {
  const [, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  return parseFileValue(value);
}

/**
 * @description
 * Take the hash of a text
 *
 * @param text - The text
 * @returns The hash, which another text has as good as never
 */
export function hashText(text: string): string {
  return hashBytes(new TextEncoder().encode(text));
}

/**
 * @description
 * Write what a project holds as a text that is the same for two projects that hold the same. Where a project is looked at from is left out.
 * What a project does not say is written as what it is shown with: the document is brought to the order the model reads one in,
 * the custom models to that of their numbers, and the guides to that of their places.
 * The browser keeps the hash of this text for each file it knows. So the guides are only written when there are any, the hover color only
 * when it is another than a new project has, the comments of the code only when they are off, how it writes the colors of palettes only when that is by their names,
 * and the HUD in a picture only when it is asked for, since all of them came after it:
 * a project from before has the hash it had.
 *
 * @param project - The project
 * @param screen - The target screen of a project that says none
 * @returns The text
 */
function writeContent(project: IProject, screen: ISize): string {
  const { document, editor } = project;
  const [, read] = readDocument(document);

  return JSON.stringify([toWrittenDocument(read ?? document), {
    ...editor,
    screen: editor.screen ?? screen,
    camera: null,
    background: editor.background ?? DEFAULT_BACKGROUND,
    hoverColor: editor.hoverColor === DEFAULT_HOVER_COLOR ? undefined : editor.hoverColor ?? undefined,
    export: editor.export === null
      ? null
      : {
          ...editor.export,
          pawn: { ...editor.export.pawn, comments: editor.export.pawn.comments ? undefined : false, gamemode: editor.export.pawn.gamemode ? true : undefined, paletteColors: editor.export.pawn.paletteColors === EPaletteColors.NAMES ? EPaletteColors.NAMES : undefined },
          picture: { ...editor.export.picture, hud: editor.export.picture.hud ? true : undefined },
        },
    customs: editor.customs.toSorted((first, second) => first.model - second.model),
    guides: editor.guides?.toSorted((first, second) => first.axis.localeCompare(second.axis) || first.position - second.position),
  }]);
}

/**
 * @description
 * Take the hash of what a project holds, apart from where it is looked at from. A project that says no target screen
 * has the one it would be shown at, which is the one the settings start a project with.
 *
 * @param project - The project
 * @returns The hash, which another project has only when it holds the same
 */
export function hashContent(project: IProject): string {
  return hashText(writeContent(project, useSettingsStore.getState().settings.editor.screen));
}

/**
 * @description
 * Check if two projects hold the same, apart from where they are looked at from.
 * One that says no target screen is taken to have the one the other says. Two that are a prefab in different versions hold the same all the same:
 * a version is when it was changed, and not what is in it. So do two whose palettes only go by other ids, as a screen that is written as text makes them each time it is read.
 *
 * @param first - A project
 * @param second - Another
 * @returns True if nothing but the camera differs, false otherwise
 */
export function isSameProject(first: IProject, second: IProject): boolean {
  const screen = first.editor.screen ?? second.editor.screen ?? useSettingsStore.getState().settings.editor.screen;
  const [one, other] = [first, second].map(({ editor, ...project }) => {
    const text = writeContent({ ...project, editor: editor.prefab === undefined ? editor : { ...editor, prefab: { ...editor.prefab, version: 0, shaped: 0 } } }, screen);

    return project.document.palettes.reduce((written, { id }, index) => written.replaceAll(JSON.stringify(id), `"palette ${index}"`), text);
  });

  return one === other;
}
