import type { ITextDraw } from "@satd/model";



/**
 * @description
 * Props of a component that shows and edits something of the selected TextDraws
 */
export interface ITextDrawsProps {

  /**
   * @description
   * The selected TextDraws, at least one, in the order of the document
   */
  textdraws: ReadonlyArray<ITextDraw>;
}
