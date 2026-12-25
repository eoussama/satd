import type { ITextDraw } from "@satd/model";



/**
 * @description
 * Props of the ModelView component
 */
export interface IModelViewProps {

  /**
   * @description
   * The model preview the view shows. What is done in the view is done to every one that is selected.
   */
  textdraw: ITextDraw;
}
