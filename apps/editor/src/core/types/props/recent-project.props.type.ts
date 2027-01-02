import type { IProjectSummary } from "../storage.type.ts";



/**
 * @description
 * The props of a project on the start page
 */
export interface IRecentProjectProps {

  /**
   * @description
   * What the lists show of the project
   */
  readonly project: IProjectSummary;

  /**
   * @description
   * Whether it is open on a tab of its own
   */
  readonly isOpen: boolean;

  /**
   * @description
   * The time it is, in milliseconds since the first of January 1970
   */
  readonly now: number;
}
