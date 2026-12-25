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
   * Whether the group is brought into view as it comes to show, for one that asks for something. It is not unless given.
   */
  revealed?: boolean;

  /**
   * @description
   * The rows of the settings
   */
  children: ReactNode;
}
