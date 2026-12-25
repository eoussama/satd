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
   * What tells the shelves there are to pick from, all of them unless given
   */
  shelves?: ReadonlyArray<string>;

  /**
   * @description
   * Called with the number of the model that is picked
   *
   * @param model - The number of the model
   */
  onPick: (model: number) => void;

  /**
   * @description
   * Called to have the custom models of the project shown, which the browser gives way to. Nothing leads there unless given.
   */
  onCustoms?: () => void;
}
