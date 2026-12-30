import type { JSX } from "react";

import { PanelLeft, PanelRight } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import SheetButton from "../../sheet/sheet-button/SheetButton.tsx";
import TabStrip from "../../tabs/tab-strip/TabStrip.tsx";
import { Separator } from "../../ui/separator.tsx";
import HudButton from "../hud-button/HudButton.tsx";
import ScreenMenu from "../screen-menu/ScreenMenu.tsx";
import ZoomControl from "../zoom-control/ZoomControl.tsx";



/**
 * @description
 * The bar over the stage, from the one panel to the other: the button that shows the layers, the tabs of the open projects and what starts another,
 * and at its end what the game shows over the screen, the button of the code, the target screen, the zoom, and the button that shows the properties.
 *
 * It gives way by its own width, whatever takes it from it: first the words and the arrows of its buttons go, then the numbers of the screen,
 * which stay in the tooltip and in the menu, then the button of the HUD, which the view menu has too, and the tabs have what is left, down to one that is whole.
 * While another window has the project only the tabs are at hand, over what says so.
 *
 * @returns The rendered bar
 */
function StageBar(): JSX.Element {
  const isAway = useProjectStore(state => state.away !== null);

  return (
    <div data-area="stage-bar" className={cn("@container/bar flex h-8 shrink-0 bg-panel shadow-[inset_0_-1px_0_var(--border)]", isAway && "relative z-50")}>
      <div inert={isAway} className="flex items-center px-1 inert:opacity-40">
        <CommandButton command={ECommand.TOGGLE_LAYERS} small align={ESide.LEFT}>
          <PanelLeft />
        </CommandButton>
      </div>

      <TabStrip />

      <div inert={isAway} className="ml-auto flex shrink-0 items-center gap-0.5 px-1 inert:opacity-40">
        <HudButton />
        <SheetButton />
        <Separator orientation="vertical" className="mx-1 @max-[36rem]/bar:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
        <ScreenMenu />
        <ZoomControl />

        <CommandButton command={ECommand.TOGGLE_PROPERTIES} small align={ESide.RIGHT}>
          <PanelRight />
        </CommandButton>
      </div>
    </div>
  );
}

export default StageBar;
