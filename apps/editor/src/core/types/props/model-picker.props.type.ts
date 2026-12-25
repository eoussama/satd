import type { TAsk } from "../../enums/ask.enum.ts";
import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * Props of the ModelPicker component
 */
export interface IModelPickerProps {

  /**
   * @description
   * The number of the model that is set, or the mark that the selected TextDraws differ
   */
  value: TShared<number>;

  /**
   * @description
   * What the dialog is called, which says what the model is picked for. "Pick a model" unless given.
   */
  title?: string;

  /**
   * @description
   * What tells the shelves there are to pick from, all of them unless given
   */
  shelves?: ReadonlyArray<string>;

  /**
   * @description
   * What the properties are asked for to open the dialog from elsewhere, nothing unless given
   */
  asks?: TAsk;

  /**
   * @description
   * Called with the number of the model that is picked
   *
   * @param model - The number of the model
   */
  onPick: (model: number) => void;
}
