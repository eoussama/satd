import type { ITextDraw } from "@satd/model";

import type { INumberField } from "../property.type.ts";



/**
 * @description
 * Props of the NumberProperty component
 */
export interface INumberPropertyProps {

  /**
   * @description
   * The selected TextDraws, whose number the field shows and edits
   */
  textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The number of a TextDraw the field is for: how it is read, written, stepped and limited
   */
  field: INumberField;

  /**
   * @description
   * What stands in the field before the number, where that is not the name of the number, which it is unless given
   */
  label?: string;

  /**
   * @description
   * What the field is called, where its row does not go by the name of the number, which is what it is called unless given
   */
  title?: string;

  /**
   * @description
   * What the number is for, in a sentence, for the tooltip of its label. Nothing unless given.
   */
  hint?: string;
}
