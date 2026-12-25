import type { ITextDraw } from "@satd/model";

import type { TColorField } from "../property.type.ts";



/**
 * @description
 * Props of the ColorProperty component
 */
export interface IColorPropertyProps {

  /**
   * @description
   * The selected TextDraws, whose color the field shows and edits
   */
  textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The color of a TextDraw the field is for: how it is read and written
   */
  field: TColorField;
}
