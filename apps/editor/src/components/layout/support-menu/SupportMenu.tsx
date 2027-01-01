import type { JSX } from "react";

import { t } from "@satd/language";
import { Coffee, HandHeart, Heart } from "lucide-react";

import { SPONSOR_URL } from "../../../core/consts/about.const.ts";
import TipLink from "../../generic/tip-link/TipLink.tsx";
import WebLink from "../../generic/web-link/WebLink.tsx";
import { DropdownMenuLinkItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * The submenu of the File menu with the ways to support the author of the editor: a tip, or a sponsorship on GitHub.
 * Each opens in a tab of its own. The about section of the settings has the same two.
 *
 * @returns The rendered submenu
 */
function SupportMenu(): JSX.Element {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <HandHeart />
        {t("layout.supportMenu.supportSatd")}
      </DropdownMenuSubTrigger>

      <DropdownMenuSubContent className="min-w-44">
        <DropdownMenuLinkItem render={<TipLink />}>
          <Coffee />
          {t("layout.leaveATip")}
        </DropdownMenuLinkItem>

        <DropdownMenuLinkItem render={<WebLink href={SPONSOR_URL} />}>
          <Heart />
          {t("layout.sponsorOnGithub")}
        </DropdownMenuLinkItem>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export default SupportMenu;
