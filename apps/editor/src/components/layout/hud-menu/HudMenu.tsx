import type { JSX } from "react";

import { t } from "@satd/language";
import { Gauge } from "lucide-react";
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";
import HudItems from "../hud-items/HudItems.tsx";



/**
 * @description
 * The menu of what the game and SA-MP show over the screen, inside the view menu
 *
 * @returns The rendered item and its menu
 */
function HudMenu(): JSX.Element {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Gauge />
        {t("layout.hudMenu.hud")}
      </DropdownMenuSubTrigger>

      <DropdownMenuSubContent className="min-w-48">
        <HudItems />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export default HudMenu;
