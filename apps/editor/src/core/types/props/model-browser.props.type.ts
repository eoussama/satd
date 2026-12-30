import type { TShared } from "../../properties/mixed.helper.ts";
import type { ITypedAhead } from "../ahead.type.ts";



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
   * What was typed in the search before the browser was loaded, which it goes on with. Nothing was unless given.
   */
  ahead?: ITypedAhead;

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

  /**
   * @description
   * Called when a model is pressed, which can be dragged out of the picker from there. None is dragged unless given.
   *
   * @param model - The number of the model
   * @param name - What it is called
   * @param press - The press
   */
  onHold?: (model: number, name: string, press: PointerEvent) => void;
}
