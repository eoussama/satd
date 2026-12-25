import type { IShortcutQuery } from "../shortcut.type.ts";



/**
 * @description
 * Props of the ShortcutSearch component
 */
export interface IShortcutSearchProps {

  /**
   * @description
   * What the list of shortcuts is searched for now
   */
  query: IShortcutQuery;

  /**
   * @description
   * Called with what the list is to be searched for, as it is typed or pressed
   *
   * @param query - What to search for
   */
  onChange: (query: IShortcutQuery) => void;
}
