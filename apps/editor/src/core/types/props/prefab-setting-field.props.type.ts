import type { ISettingTarget } from "../setting-target.type.ts";



/**
 * @description
 * Props of the PrefabSettingField component
 */
export interface IPrefabSettingFieldProps {

  /**
   * @description
   * The setting, and where it is changed
   */
  target: ISettingTarget;
}
