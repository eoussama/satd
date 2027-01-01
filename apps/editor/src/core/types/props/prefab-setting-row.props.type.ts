import type { ISettingTarget } from "../setting-target.type.ts";



/**
 * @description
 * Props of the PrefabSettingRow component
 */
export interface IPrefabSettingRowProps {

  /**
   * @description
   * The setting, where the prefab has it
   */
  target: ISettingTarget;

  /**
   * @description
   * Whether it is the first of the prefab, which cannot go up
   */
  isFirst: boolean;

  /**
   * @description
   * Whether it is the last of the prefab, which cannot go down
   */
  isLast: boolean;

  /**
   * @description
   * Whether its name is typed over
   */
  isRenaming: boolean;

  /**
   * @description
   * Called with whether its name is typed over from now on
   *
   * @param isRenaming - Whether it is
   */
  onRename: (isRenaming: boolean) => void;

  /**
   * @description
   * Called as the setting is taken out, before it is gone
   */
  onRemove: () => void;
}
