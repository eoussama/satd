import type { ReactNode } from "react";

import type { TPanel } from "../../enums/panel.enum.ts";



/**
 * @description
 * Props of the Panel component
 */
export interface IPanelProps {

  /**
   * @description
   * Which panel it is, which tells its title, its side and where its settings are kept
   */
  panel: TPanel;

  /**
   * @description
   * What stands in the header in place of the title, such as the tabs of a panel that has several.
   * The title is then still the heading of the panel, for whoever does not see it.
   */
  header?: ReactNode;

  /**
   * @description
   * The buttons at the end of the header, before the one that collapses the panel
   */
  actions?: ReactNode;

  /**
   * @description
   * Whether the button that collapses it only shows where the panels lie over the stage, in a window too narrow for them beside it:
   * the top bar has one for it. It shows everywhere unless given.
   */
  bare?: boolean;

  /**
   * @description
   * What the panel holds, under its header
   */
  children?: ReactNode;
}
