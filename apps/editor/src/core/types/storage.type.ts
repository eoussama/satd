import type { IProject } from "./project.type.ts";



/**
 * @description
 * What the lists of projects show of a project, without reading the project itself
 */
export interface IProjectSummary {

  /**
   * @description
   * What tells the project from every other the browser keeps
   */
  readonly id: string;

  /**
   * @description
   * What the project is called, which is the name of its document
   */
  readonly name: string;

  /**
   * @description
   * How many TextDraws the project has
   */
  readonly count: number;

  /**
   * @description
   * When the project was last kept, in milliseconds since the first of January 1970
   */
  readonly updatedAt: number;

  /**
   * @description
   * Whether it is a prefab, which the lists of projects leave out. It is not there for one that is none.
   */
  readonly isPrefab?: true;

  /**
   * @description
   * Whether it is a template of the user's own, which the lists of projects leave out too. It is not there for one that is none.
   */
  readonly isTemplate?: true;
}

/**
 * @description
 * A project as the browser keeps it: one record, written whole or not at all.
 * The project itself is in it as the JSON text the editor saves, so that reading it back goes through the same check
 * as reading a file: nothing the browser kept is trusted more than that.
 */
export interface IProjectRecord extends IProjectSummary {

  /**
   * @description
   * The version of the format the record is in, which tells a record an older build kept from the ones this build reads
   */
  readonly version: 1;

  /**
   * @description
   * The project, as the JSON text the editor saves
   */
  readonly project: string;
}

/**
 * @description
 * A project as it was read from the browser, with what the lists show of it as it is kept
 */
export interface IKeptProject {

  /**
   * @description
   * The project
   */
  readonly project: IProject;

  /**
   * @description
   * What the lists show of the project, with when the browser last kept it
   */
  readonly summary: IProjectSummary;
}

/**
 * @description
 * A project as it is put aside while the window is left, for the database to take when the editor next opens
 */
export interface IAsideProject {

  /**
   * @description
   * The record of the project as the window had it
   */
  readonly record: IProjectRecord;

  /**
   * @description
   * When the browser last kept the project as far as the window knew, in milliseconds since the first of January 1970,
   * or 0 when it never knew the browser to keep it. A version the database keeps later than that is another window's,
   * and what was put aside is not written over it.
   */
  readonly since: number;

  /**
   * @description
   * What tells the picture of the user's own the project began with from others, where the browser did not keep that for the project yet.
   * It is too large to be put aside, and new projects can begin with another by the time the database takes the project.
   */
  readonly picture?: string;
}
