import type { ReactNode } from "react";

import type { TPanel } from "../../enums/panel.enum.ts";



/**
 * @description
 * Props of the Panel component.
 */
export interface IPanelProps {

  /**
   * @description
   * Which panel it is, which tells its title, its side and where its settings are kept
   */
  panel: TPanel;

  /**
   * @description
   * What the panel holds, under its header
   */
  children?: ReactNode;
}
