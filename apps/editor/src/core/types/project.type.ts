import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, TColor } from "@satd/model";
import type { IPrefabMark } from "@satd/prefab";
import type { ICamera, ISize } from "@satd/viewport";

import type { IBackground } from "./background.type.ts";
import type { ICustomEntry } from "./custom.type.ts";
import type { IExportSettings } from "./export.type.ts";
import type { TSavedGuide } from "./guide.type.ts";
import type { IFileTie } from "./tie.type.ts";



/**
 * @description
 * What the editor keeps of a project beside its document: how the user left its TextDraws in the editor,
 * the screen it is laid out for, where it was looked at from, what the screen shows behind the TextDraws, the color what a player points at takes,
 * the custom models it uses, how it is exported, the text it is written as, and the guides that lie over it.
 * None of it is the game's. It is saved with the project and never exported.
 */
export interface IEditorData {

  /**
   * @description
   * The ids of the TextDraws that are hidden in the editor, in the order the document has them
   */
  readonly hidden: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the TextDraws that are locked in the editor, in the order the document has them
   */
  readonly locked: ReadonlyArray<string>;

  /**
   * @description
   * The target screen of the project: the resolution the game's screen is laid out at, in pixels.
   * It is null in a project that does not say, which is then laid out at the screen the settings start a project with.
   */
  readonly screen: TNullable<ISize>;

  /**
   * @description
   * The camera the project was last looked at from, or null in a project that does not say,
   * which is then shown whole
   */
  readonly camera: TNullable<ICamera>;

  /**
   * @description
   * What the game's screen shows behind the TextDraws, or null in a project that does not say, which is then shown over black.
   * A picture is not in the project: it stays in the browser, beside it.
   */
  readonly background: TNullable<IBackground>;

  /**
   * @description
   * The color what a player points at takes while they select TextDraws, or null in a project that does not say,
   * which then has the one a new project has
   */
  readonly hoverColor: TNullable<TColor>;

  /**
   * @description
   * Which color of a palette of the document that color follows, left out where it follows none
   */
  readonly hoverNamed?: INamedColor;

  /**
   * @description
   * The custom models of the server the project is for, each with the names and the hashes of its two files.
   * The files are not in the project: they stay in the browser, beside it.
   */
  readonly customs: ReadonlyArray<ICustomEntry>;

  /**
   * @description
   * How the project is exported, or null in a project that does not say, which is then exported as any new one is
   */
  readonly export: TNullable<IExportSettings>;

  /**
   * @description
   * The text the document is written as, with the comments, the groups and the named values of whoever wrote it (docs/dsl.md),
   * or null in a project nobody wrote any of, whose document can be printed as text at any time.
   * The document is what counts: a text that says something else is brought to it when the project is opened.
   */
  readonly sheet: TNullable<string>;

  /**
   * @description
   * The guides of the project, in canvas units. A project with none says nothing of them, so that it is saved as it was before there were guides.
   */
  readonly guides?: ReadonlyArray<TSavedGuide>;

  /**
   * @description
   * What is kept of the prefab the project is, for its copies to follow it by. A project that is none says nothing of it.
   */
  readonly prefab?: IPrefabMark;
}

/**
 * @description
 * What a project is created from beside its document. Whatever is left out is taken as nothing.
 */
export interface IEditorInit {

  /**
   * @description
   * The ids of the TextDraws that are hidden in the editor, in any order
   */
  readonly hidden?: Iterable<string>;

  /**
   * @description
   * The ids of the TextDraws that are locked in the editor, in any order
   */
  readonly locked?: Iterable<string>;

  /**
   * @description
   * The target screen of the project, in pixels
   */
  readonly screen?: TNullable<ISize>;

  /**
   * @description
   * The camera the project is looked at from
   */
  readonly camera?: TNullable<ICamera>;

  /**
   * @description
   * What the game's screen shows behind the TextDraws
   */
  readonly background?: TNullable<IBackground>;

  /**
   * @description
   * The color what a player points at takes while they select TextDraws
   */
  readonly hoverColor?: TNullable<TColor>;

  /**
   * @description
   * Which color of a palette of the document that color follows
   */
  readonly hoverNamed?: TNullable<INamedColor>;

  /**
   * @description
   * The custom models of the server the project is for
   */
  readonly customs?: ReadonlyArray<ICustomEntry>;

  /**
   * @description
   * How the project is exported
   */
  readonly export?: TNullable<IExportSettings>;

  /**
   * @description
   * The text the document is written as
   */
  readonly sheet?: TNullable<string>;

  /**
   * @description
   * What is kept of the prefab the project is
   */
  readonly prefab?: TNullable<IPrefabMark>;
}

/**
 * @description
 * A project: what the editor saves and opens again. It is the document, which is what the game is given,
 * and beside it what only the editor needs. This is the one place that says what is saved beside a document.
 */
export interface IProject {

  /**
   * @description
   * The version of the format the project is in, which tells how to read an older one
   */
  readonly version: 1;

  /**
   * @description
   * The document: the TextDraws, as a script creates them
   */
  readonly document: IDocument;

  /**
   * @description
   * What the editor keeps beside the document
   */
  readonly editor: IEditorData;
}

/**
 * @description
 * What a project held at a moment, kept to tell whether the project has changed since.
 * A document is never changed in place, so it is told apart by which it is. What is hidden and locked is told by the ids.
 */
export interface IProjectMark {

  /**
   * @description
   * The document the project had
   */
  readonly document: IDocument;

  /**
   * @description
   * The ids of the TextDraws that were hidden in the editor
   */
  readonly hidden: ReadonlySet<string>;

  /**
   * @description
   * The ids of the TextDraws that were locked in the editor
   */
  readonly locked: ReadonlySet<string>;

  /**
   * @description
   * The target screen the project had, in pixels
   */
  readonly screen: ISize;

  /**
   * @description
   * The camera the project was looked at from
   */
  readonly camera: ICamera;

  /**
   * @description
   * What the game's screen showed behind the TextDraws
   */
  readonly background: IBackground;

  /**
   * @description
   * The color what a player pointed at took
   */
  readonly hoverColor: TColor;

  /**
   * @description
   * Which color of a palette that followed, or null where it followed none
   */
  readonly hoverNamed: TNullable<INamedColor>;

  /**
   * @description
   * The custom models the project had. The list is never changed in place, so it is told apart by which it is.
   */
  readonly customs: ReadonlyArray<ICustomEntry>;

  /**
   * @description
   * How the project was exported
   */
  readonly export: IExportSettings;
}

/**
 * @description
 * A project as a project file holds it
 */
export interface IFiledProject {

  /**
   * @description
   * The id the project had in the browser that wrote the file, or null in a file that does not say
   */
  readonly id: TNullable<string>;

  /**
   * @description
   * The project
   */
  readonly project: IProject;
}

/**
 * @description
 * The file the project being edited was opened from or saved to last: what ties the project to it, as the browser keeps that,
 * and what the project held when the two were the same
 */
export interface IProjectFile extends IFileTie {

  /**
   * @description
   * What the project held when the file was last read or written, which tells whether the file is behind.
   * For a file that was behind already as the project was opened it is what no project holds.
   */
  readonly mark: IProjectMark;

  /**
   * @description
   * What the project held when the user last chose to leave the file behind, or null when they did not.
   * They are not asked about the file again until the project changes.
   */
  readonly left: TNullable<IProjectMark>;
}
