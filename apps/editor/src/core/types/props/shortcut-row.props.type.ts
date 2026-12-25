import type { IShortcutRow } from "../shortcut.type.ts";



/**
 * @description
 * Props of the ShortcutRow component
 */
export interface IShortcutRowProps {

  /**
   * @description
   * The command the row is for, with its shortcuts
   */
  row: IShortcutRow;
}
