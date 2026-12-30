import type { TNullable } from "@eoussama/core";
import type { IPrefabMark } from "@satd/prefab";

import type { TAway } from "../../enums/away.enum.ts";
import type { TSaveStatus } from "../../enums/save-status.enum.ts";
import type { TStorageFailure } from "../../enums/storage-failure.enum.ts";
import type { IProjectFile, IProjectMark } from "../project.type.ts";
import type { IProjectSummary } from "../storage.type.ts";



/**
 * @description
 * The state of the project being edited as far as keeping it goes: which project it is among those the browser keeps,
 * whether the browser has it as it is now, and the file it is tied to. The project itself is in the document and view stores.
 */
export interface IProjectState {

  /**
   * @description
   * The id of the project being edited, under which the browser keeps it
   */
  id: string;

  /**
   * @description
   * What the lists show of each project the browser keeps, the one kept last first.
   * The project being edited is among them once it was kept, which a new one is at its first change.
   */
  projects: ReadonlyArray<IProjectSummary>;

  /**
   * @description
   * What the project held when the browser last kept it, or when it was opened.
   * It is null while a project is being opened, when there is nothing to compare with yet and nothing is kept.
   */
  kept: TNullable<IProjectMark>;

  /**
   * @description
   * Whether the browser keeps the project as it is now
   */
  status: TSaveStatus;

  /**
   * @description
   * Why the project could not be kept, or null when nothing failed
   */
  failure: TNullable<TStorageFailure>;

  /**
   * @description
   * The file the project was opened from or saved to last, or null for a project that has none
   */
  file: TNullable<IProjectFile>;

  /**
   * @description
   * Why this window does not edit the project that it shows, which another window has, or null while it does.
   * One window edits a project at a time, and nothing of it is kept from any other.
   */
  away: TNullable<TAway>;

  /**
   * @description
   * What is kept of the prefab the project is, for its copies to follow it by, or null for a project that is none. A prefab is edited as a project is,
   * under its own id.
   */
  prefab: TNullable<IPrefabMark>;

  /**
   * @description
   * Begin opening a project: it becomes the one being edited, with no file and as no prefab, and nothing is kept until it has settled
   *
   * @param id - The id of the project
   */
  open: (id: string) => void;

  /**
   * @description
   * End opening a project: what it holds now is what is kept of it, and the file it came from is the one it is tied to
   *
   * @param mark - What the project holds, now that it is opened
   * @param file - The file it was opened from, or null when it was not opened from one
   */
  settle: (mark: IProjectMark, file: TNullable<IProjectFile>) => void;

  /**
   * @description
   * Take the list of the projects the browser keeps
   *
   * @param projects - What the lists show of each project, the one kept last first
   */
  list: (projects: ReadonlyArray<IProjectSummary>) => void;

  /**
   * @description
   * Take note that the browser kept a project: it is listed as it was kept, where the time it was kept at puts it.
   * When it is the project being edited, what it held then is what is kept of it. A window that left it to another one meanwhile
   * takes no note of that: it has nothing to keep of it anymore.
   *
   * @param summary - What the lists show of the project as it was kept
   * @param mark - What the project held when it was kept, or null for a project that is not the one being edited
   */
  keep: (summary: IProjectSummary, mark: TNullable<IProjectMark>) => void;

  /**
   * @description
   * Take a project out of the list, once the browser no longer keeps it
   *
   * @param id - The id of the project
   */
  forget: (id: string) => void;

  /**
   * @description
   * Say whether the browser keeps the project as it is now, and why not when it could not
   *
   * @param status - Whether the browser keeps the project as it is now
   * @param failure - Why the project could not be kept, nothing unless given
   */
  report: (status: TSaveStatus, failure?: TNullable<TStorageFailure>) => void;

  /**
   * @description
   * Tie the project to a file, or to none
   *
   * @param file - The file it was saved to, or null
   */
  attach: (file: TNullable<IProjectFile>) => void;

  /**
   * @description
   * Leave the project to another window: it goes on showing here, and nothing of it is kept from here anymore
   *
   * @param away - Why this window does not edit it
   */
  leave: (away: TAway) => void;

  /**
   * @description
   * Go on with the project that was left to another window, as it is here
   *
   * @param mark - What the browser keeps of the project
   */
  resume: (mark: IProjectMark) => void;
}
