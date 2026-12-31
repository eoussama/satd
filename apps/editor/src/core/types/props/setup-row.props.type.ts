import type { ReactNode } from "react";



/**
 * @description
 * Props of the SetupRow component
 */
export interface ISetupRowProps {

  /**
   * @description
   * What is chosen in the row
   */
  label: string;

  /**
   * @description
   * What it is for, in a line under its name
   */
  hint: string;

  /**
   * @description
   * Whether what it is chosen with takes the whole width under its name, as cards and pictures do. It stands at the end of the line unless given.
   */
  isWide?: boolean;

  /**
   * @description
   * What it is chosen with
   */
  children: ReactNode;
}
