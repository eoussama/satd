import type { JSX } from "react";

import { t } from "@satd/language";
import { Coffee } from "lucide-react";
import TipLink from "../../generic/tip-link/TipLink.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The link of the top bar to leave the author of the editor a tip, in the quiet look of the menus. It opens in a tab of its own.
 * In a window narrower than 1440 pixels it is an icon, and its tooltip has the words. In one narrower than 640 pixels only the File menu has it.
 *
 * @returns The rendered link
 */
function TipButton(): JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <TipLink
            className="inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium whitespace-nowrap transition-colors select-none hover:bg-muted active:bg-accent focus-frame max-[90rem]:w-7 max-[90rem]:px-0 max-sm:hidden"
          />
        )}
      >
        <Coffee className="size-4 shrink-0" />
        <span className="max-[90rem]:sr-only">{t("layout.leaveATip")}</span>
      </TooltipTrigger>

      <TooltipContent>{t("layout.leaveATipToSupportSatd")}</TooltipContent>
    </Tooltip>
  );
}

export default TipButton;
