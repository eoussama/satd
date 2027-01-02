import type { JSX } from "react";

import { cn } from "../../../core/utils/cn.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import SheetButton from "../../sheet/sheet-button/SheetButton.tsx";
import TabStrip from "../../tabs/tab-strip/TabStrip.tsx";
import { Separator } from "../../ui/separator.tsx";
import HudButton from "../hud-button/HudButton.tsx";
import ScreenMenu from "../screen-menu/ScreenMenu.tsx";
import ZoomControl from "../zoom-control/ZoomControl.tsx";



/**
 * @description
 * The bar over the stage, from the toolbox to the side panel: the tabs of the open projects and what starts another,
 * and at its end what the game shows over the screen, the button of the code, the target screen and the zoom.
 *
 * It gives way by its own width, whatever takes it from it: first the words and the arrows of its buttons go, then the numbers of the screen,
 * which stay in the tooltip and in the menu, then the button of the HUD, which the view menu has too, and the tabs have what is left, down to one that is whole.
 * While another window has the project only the tabs are at hand, over what says so. They are all there is while the start page shows.
 *
 * @returns The rendered bar
 */
function StageBar(): JSX.Element {
  const isAway = useProjectStore(state => state.away !== null);
  const isStart = useAtStart();

  return (
    <div data-area="stage-bar" className={cn("@container/bar flex h-8 shrink-0 bg-panel shadow-[inset_0_-1px_0_var(--border)]", isAway && "relative z-50")}>
      <TabStrip />

      {!isStart && (
        <div inert={isAway} className="ms-auto flex shrink-0 items-center gap-0.5 px-1 inert:opacity-40">
          <HudButton />
          <SheetButton />
          <Separator orientation="vertical" className="mx-1 @max-[36rem]/bar:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
          <ScreenMenu />
          <ZoomControl />
        </div>
      )}
    </div>
  );
}

export default StageBar;
