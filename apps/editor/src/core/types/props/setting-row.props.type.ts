import type { ReactNode } from "react";



/**
 * @description
 * Props of the SettingRow component
 */
export interface ISettingRowProps {

  /**
   * @description
   * What the setting is called
   */
  label: string;

  /**
   * @description
   * What the setting does, in a sentence under its name. Nothing unless given.
   */
  hint?: string;

  /**
   * @description
   * The control of the setting, which is called the same as the setting. A row that only says something has none.
   */
  children?: ReactNode;
}
