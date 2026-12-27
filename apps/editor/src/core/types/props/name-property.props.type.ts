import type { ITextDraw } from "@satd/model";



/**
 * @description
 * Props of the NameProperty component
 */
export interface INamePropertyProps {

  /**
   * @description
   * The selected TextDraws. One is renamed in the field, and several are only counted: a name is given to one.
   */
  textdraws: ReadonlyArray<ITextDraw>;
}
