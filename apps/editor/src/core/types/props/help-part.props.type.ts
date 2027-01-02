import type { ReactNode } from "react";



/**
 * @description
 * The props of a part of the lists of the help
 */
export interface IHelpPartProps {

  /**
   * @description
   * What is in it
   */
  readonly title: string;

  /**
   * @description
   * What there is to do with all of it, nothing unless given
   */
  readonly action?: ReactNode;

  /**
   * @description
   * Its lines
   */
  readonly children: ReactNode;
}
