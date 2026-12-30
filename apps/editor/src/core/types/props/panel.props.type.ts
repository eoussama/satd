import type { ReactNode } from "react";

import type { TPanel } from "../../enums/panel.enum.ts";



/**
 * @description
 * Props of the Panel component
 */
export interface IPanelProps {

  /**
   * @description
   * Which panel it is, which tells where its settings are kept
   */
  panel: TPanel;

  /**
   * @description
   * What the panel holds: its parts, each with a header of its own. The edge that resizes it is in the first of them.
   */
  children: ReactNode;
}
