import type { TSheetTab } from "../../enums/sheet-tab.enum.ts";



/**
 * @description
 * Props of the SheetTabs component
 */
export interface ISheetTabsProps {

  /**
   * @description
   * The tab that shows
   */
  tab: TSheetTab;

  /**
   * @description
   * What the ids of the two tabs start with, each of which ends with what the tab is
   */
  id: string;
}
