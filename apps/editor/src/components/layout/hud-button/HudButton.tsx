import type { JSX } from "react";

import { t } from "@satd/language";
import { ChevronDown, Gauge } from "lucide-react";
import { isAnyHudShown } from "../../../core/hud/parts.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import HudItems from "../hud-items/HudItems.tsx";



/**
 * @description
 * What the game and SA-MP show over the screen, in the bar over the stage: a button that opens the menu of all of it.
 * It is as bright as the screen and the zoom beside it once any of it shows, and as dim as the button of the code while none does.
 * Where the bar has little room it is an icon, and where it has none for that either it goes: the view menu has the same menu, and the properties the same switches.
 * Its tooltip says what it is about, since the short word is for those who know it.
 *
 * @returns The rendered button and its menu
 */
function HudButton(): JSX.Element {
  const isShown = useSettingsStore(state => isAnyHudShown(state.settings.hud));

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={(
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="sm" data-tour="extras" className={cn("gap-1.5 px-1.5 font-normal @max-[36rem]/bar:w-6 @max-[36rem]/bar:px-0 @max-[21rem]/bar:hidden", isShown && "text-foreground")} />}
            />
          )}
        >
          <Gauge className="hidden size-3.5 @max-[36rem]/bar:block" />
          <span className="@max-[36rem]/bar:sr-only">{t("layout.hudButton.hud")}</span>
          <ChevronDown className="size-3.5 text-muted-foreground @max-[36rem]/bar:hidden" />
        </TooltipTrigger>

        <TooltipContent>{t("layout.whatTheGameShowsOverTheScreen")}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="min-w-48">
        <HudItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default HudButton;
