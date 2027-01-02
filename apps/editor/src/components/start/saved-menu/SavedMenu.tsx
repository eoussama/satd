import type { JSX } from "react";

import type { ISavedMenuProps } from "../../../core/types/props/saved-menu.props.type.ts";

import { t } from "@satd/language";
import { Ellipsis } from "lucide-react";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What is done with something saved, in a menu behind a button with three dots
 *
 * @param props - The saved menu props
 * @returns The rendered button and its menu
 */
function SavedMenu(props: ISavedMenuProps): JSX.Element {
  const { name, buttonRef, children } = props;
  const label = t("common.moreOfName", { name });

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger ref={buttonRef} render={<Button variant="ghost" size="icon-sm" aria-label={label} className="shrink-0" />} />}>
          <Ellipsis className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent className="h-auto min-h-6 py-0.75 wrap-anywhere whitespace-normal">{label}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="min-w-44">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

export default SavedMenu;
