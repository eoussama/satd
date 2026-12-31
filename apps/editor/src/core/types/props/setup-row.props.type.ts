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
   * What it is chosen with
   */
  children: ReactNode;
}
