import type { JSX } from "react";

import { EPanel } from "../../../core/enums/panel.enum.ts";
import Panel from "../panel/Panel.tsx";
import SideHalves from "../side-halves/SideHalves.tsx";



/**
 * @description
 * The side panel, at the right edge of the window, with the properties over the layers.
 * They share its height, and either can be collapsed to its header, which leaves the rest to the other one.
 *
 * @returns The rendered panel, or nothing while it is closed
 */
function SidePanel(): JSX.Element {
  return (
    <Panel panel={EPanel.SIDE}>
      <SideHalves />
    </Panel>
  );
}

export default SidePanel;
