import type { TNullable } from "@eoussama/core";

import type { TAway } from "../core/enums/away.enum.ts";
import type { TSaveStatus } from "../core/enums/save-status.enum.ts";
import type { TStorageFailure } from "../core/enums/storage-failure.enum.ts";
import type { IProjectFile, IProjectMark } from "../core/types/project.type.ts";
import type { IProjectState } from "../core/types/state/project-state.type.ts";
import type { IProjectSummary } from "../core/types/storage.type.ts";

import { create } from "zustand";
import { ESaveStatus } from "../core/enums/save-status.enum.ts";
import { createId } from "../core/utils/id.ts";



/**
 * @description
 * State management store for the project being edited, as far as keeping it goes.
 * It starts with a project of its own that the browser does not keep yet, with no file, and with nothing being kept:
 * what opens the editor's session says which project it is.
 */
export const useProjectStore = create<IProjectState>((set, get) => ({

  /**
   * @description
   * The id of the project being edited
   */
  id: createId(),

  /**
   * @description
   * What the lists show of each project the browser keeps
   */
  projects: [],

  /**
   * @description
   * What the project held when the browser last kept it
   */
  kept: null,

  /**
   * @description
   * Whether the browser keeps the project as it is now
   */
  status: ESaveStatus.SAVED,

  /**
   * @description
   * Why the project could not be kept
   */
  failure: null,

  /**
   * @description
   * The file the project was opened from or saved to last
   */
  file: null,

  /**
   * @description
   * Why this window does not edit the project that it shows
   */
  away: null,

  /**
   * @description
   * What is kept of the prefab the project is
   */
  prefab: null,

  /**
   * @description
   * Begin opening a project
   *
   * @param id - The id of the project
   */
  open(id: string): void {
    set({ id, kept: null, file: null, away: null, prefab: null });
  },

  /**
   * @description
   * End opening a project
   *
   * @param mark - What the project holds, now that it is opened
   * @param file - The file it was opened from, or null
   */
  settle(mark: IProjectMark, file: TNullable<IProjectFile>): void {
    set({ kept: mark, file });
  },

  /**
   * @description
   * Take the list of the projects the browser keeps
   *
   * @param projects - What the lists show of each project
   */
  list(projects: ReadonlyArray<IProjectSummary>): void {
    set({ projects });
  },

  /**
   * @description
   * Take note that the browser kept a project
   *
   * @param summary - What the lists show of the project as it was kept
   * @param mark - What the project held when it was kept, or null
   */
  keep(summary: IProjectSummary, mark: TNullable<IProjectMark>): void {
    const { id, kept, away, projects } = get();
    const others = projects.filter(project => project.id !== summary.id);

    set({
      projects: [...others, summary].toSorted((first, second) => second.updatedAt - first.updatedAt),
      kept: summary.id === id && mark !== null && away === null ? mark : kept,
    });
  },

  /**
   * @description
   * Take a project out of the list
   *
   * @param id - The id of the project
   */
  forget(id: string): void {
    const { projects } = get();

    if (projects.some(project => project.id === id)) {
      set({ projects: projects.filter(project => project.id !== id) });
    }
  },

  /**
   * @description
   * Say whether the browser keeps the project as it is now
   *
   * @param status - Whether the browser keeps the project as it is now
   * @param failure - Why the project could not be kept, nothing unless given
   */
  report(status: TSaveStatus, failure: TNullable<TStorageFailure> = null): void {
    if (status !== get().status || failure !== get().failure) {
      set({ status, failure });
    }
  },

  /**
   * @description
   * Tie the project to a file, or to none
   *
   * @param file - The file it was saved to, or null
   */
  attach(file: TNullable<IProjectFile>): void {
    set({ file });
  },

  /**
   * @description
   * Leave the project to another window
   *
   * @param away - Why this window does not edit it
   */
  leave(away: TAway): void {
    set({ away, kept: null });
  },

  /**
   * @description
   * Go on with the project that was left to another window
   *
   * @param mark - What the browser keeps of the project
   */
  resume(mark: IProjectMark): void {
    set({ away: null, kept: mark });
  },
}));
