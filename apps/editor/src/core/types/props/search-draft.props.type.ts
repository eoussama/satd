import type { ITypedAhead } from "../ahead.type.ts";



/**
 * @description
 * Props of the SearchDraft component
 */
export interface ISearchDraftProps {

  /**
   * @description
   * What the field is called
   */
  label: string;

  /**
   * @description
   * What stands in the field while it is empty
   */
  placeholder: string;

  /**
   * @description
   * What was typed so far
   */
  ahead: ITypedAhead;

  /**
   * @description
   * Called with what was typed as it changes, and once Enter was pressed on it
   *
   * @param ahead - What was typed
   */
  onChange: (ahead: ITypedAhead) => void;
}
