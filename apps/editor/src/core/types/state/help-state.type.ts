import type { TNullable } from "@eoussama/core";

import type { IHelpRecord, THelpTarget } from "../help.type.ts";



/**
 * @description
 * The state of the help
 */
export interface IHelpState extends IHelpRecord {

  /**
   * @description
   * What is searched for in it
   */
  query: string;

  /**
   * @description
   * Whether the panel was asked for, or something else to read in it, and is to have the focus
   */
  isAsked: boolean;

  /**
   * @description
   * What is pointed at in the editor, or null while nothing is. Each time is another object, so that the same can be pointed at again.
   */
  pointed: TNullable<THelpTarget>;

  /**
   * @description
   * Open the panel, on what was read last unless told otherwise
   *
   * @param entry - The id of what to read, or null for the lists
   */
  open: (entry?: TNullable<string>) => void;

  /**
   * @description
   * Close the panel. What was read is there again as it opens.
   */
  close: () => void;

  /**
   * @description
   * Read something else
   *
   * @param entry - Its id, or null for the lists
   */
  read: (entry: TNullable<string>) => void;

  /**
   * @description
   * Take note that the panel has the focus
   */
  settle: () => void;

  /**
   * @description
   * Search the help
   *
   * @param query - What for
   */
  search: (query: string) => void;

  /**
   * @description
   * Go to a step of a tutorial, which begins it
   *
   * @param id - The id of the tutorial
   * @param step - The step, counted from 0
   */
  goTo: (id: string, step: number) => void;

  /**
   * @description
   * Take note that somebody went through a tutorial, and go back to the lists
   *
   * @param id - The id of the tutorial
   */
  finish: (id: string) => void;

  /**
   * @description
   * Point at something in the editor
   *
   * @param target - Where it is, or null to point at nothing anymore
   */
  point: (target: TNullable<THelpTarget>) => void;
}
