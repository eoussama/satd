import type { ReactNode } from "react";



/**
 * @description
 * The props of a line of the help that leads somewhere
 */
export interface IHelpLineProps {

  /**
   * @description
   * What stands before it
   */
  readonly icon: ReactNode;

  /**
   * @description
   * What it says
   */
  readonly title: string;

  /**
   * @description
   * What a screen reader says of it, the title unless given
   */
  readonly label?: string;

  /**
   * @description
   * What stands at its end, nothing unless given
   */
  readonly note?: ReactNode;

  /**
   * @description
   * Called as it is clicked
   */
  readonly onClick: () => void;
}
