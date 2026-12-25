import type { JSX } from "react";

import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useIssues } from "../../../hooks/issues.hook.ts";
import { useShortcuts } from "../../../hooks/shortcuts.hook.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayersPanel from "../layers-panel/LayersPanel.tsx";
import Panel from "../panel/Panel.tsx";
import Stage from "../stage/Stage.tsx";
import StatusBar from "../status-bar/StatusBar.tsx";
import TopBar from "../top-bar/TopBar.tsx";



/**
 * @description
 * The editor's frame: the top bar, the stage between the layers panel and the properties panel, and the status bar.
 * It fills the window, and is where key presses become commands and where the document is validated.
 *
 * @returns The rendered editor
 */
function App(): JSX.Element {
  useShortcuts();
  useIssues();

  return (
    <TooltipProvider delay={500}>
      <div className="flex h-full flex-col">
        <TopBar />

        <div className="flex min-h-0 flex-1">
          <LayersPanel />
          <Stage />
          <Panel panel={EPanel.PROPERTIES} />
        </div>

        <StatusBar />
      </div>
    </TooltipProvider>
  );
}

export default App;
