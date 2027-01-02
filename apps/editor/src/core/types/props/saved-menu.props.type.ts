import type { ReactNode, Ref } from "react";



/**
 * @description
 * The props of the menu of something saved
 */
export interface ISavedMenuProps {

  /**
   * @description
   * What it is called
   */
  readonly name: string;

  /**
   * @description
   * The button that opens it, for the keys to go back to
   */
  readonly buttonRef?: Ref<HTMLButtonElement>;

  /**
   * @description
   * What is in it
   */
  readonly children: ReactNode;
}
