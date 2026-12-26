import type { ReactNode } from "react";



/**
 * @description
 * Props of the EditItems component
 */
export interface IEditItemsProps {

  /**
   * @description
   * What the menu has of its own between what the clipboard does and what changes the selected TextDraws, with the line after it.
   * There is nothing unless given.
   */
  children?: ReactNode;
}
