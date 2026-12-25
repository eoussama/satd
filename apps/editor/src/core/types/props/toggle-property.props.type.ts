import type { ITextDraw } from "@satd/model";

import type { TToggleField } from "../property.type.ts";



/**
 * @description
 * Props of the ToggleProperty component
 */
export interface ITogglePropertyProps {

  /**
   * @description
   * The selected TextDraws, of which the switch shows and sets what is on or off
   */
  textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * What of a TextDraw the switch is for: how it is read and written
   */
  field: TToggleField;
}
