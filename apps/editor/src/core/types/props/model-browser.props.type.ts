import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * Props of the ModelBrowser component
 */
export interface IModelBrowserProps {

  /**
   * @description
   * The number of the model that is set, or the mark that the selected TextDraws differ
   */
  value: TShared<number>;

  /**
   * @description
   * Called with the number of the model that is picked
   *
   * @param model - The number of the model
   */
  onPick: (model: number) => void;
}
