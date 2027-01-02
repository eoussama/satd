import type { IProjectSummary } from "../storage.type.ts";



/**
 * @description
 * The props of a template of the user's own
 */
export interface ISavedTemplateProps {

  /**
   * @description
   * What the lists show of it
   */
  readonly template: IProjectSummary;
}
