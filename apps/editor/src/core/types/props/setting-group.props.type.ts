import type { ReactNode } from "react";



/**
 * @description
 * Props of the SettingGroup component
 */
export interface ISettingGroupProps {

  /**
   * @description
   * What the settings of the group are called together
   */
  title: string;

  /**
   * @description
   * The rows of the settings
   */
  children: ReactNode;
}
