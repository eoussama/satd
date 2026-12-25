import type { ITextDraw } from "@satd/model";

import type { TAsk } from "../../enums/ask.enum.ts";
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

  /**
   * @description
   * What the properties are asked for to open the picker of the color from elsewhere, nothing unless given
   */
  asks?: TAsk;
}
