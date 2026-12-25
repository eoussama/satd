import type { ReactNode } from "react";



/**
 * @description
 * Props of the OptionMore component
 */
export interface IOptionMoreProps {

  /**
   * @description
   * Whether the options show from the start
   */
  initially: boolean;

  /**
   * @description
   * The options that are put away
   */
  children: ReactNode;
}
