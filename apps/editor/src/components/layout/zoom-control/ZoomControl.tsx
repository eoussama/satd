import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import { t } from "@satd/language";
import { ChevronDown, Maximize, Percent, SquareDashedMousePointer, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { formatZoom, parseZoom } from "../../../core/view/zoom.helper.ts";
import { useViewStore } from "../../../state/view.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The zoom control of the bar over the stage: a field that shows the zoom as a percentage, and a menu of the ways to zoom.
 * A percentage typed in the field is zoomed to on Enter or when the field is left, around the middle of the view,
 * and Escape gives up on it. What cannot be read as a percentage changes nothing.
 * The field renders again only when the percentage it shows changes, not with every move of the camera.
 *
 * @returns The rendered field and the button of its menu
 */
function ZoomControl(): JSX.Element {
  const zoom = useViewStore(state => formatZoom(state.camera.zoom));
  const [draft, setDraft] = useState<TNullable<string>>(null);
  const draftRef = useRef<TNullable<string>>(null);

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param value - What the field holds while it is typed in, or null once it is not
   */
  const edit = (value: TNullable<string>): void => {
    draftRef.current = value;
    setDraft(value);
  };

  /**
   * @description
   * Zoom to what was typed, if it is a percentage, and show the zoom again
   */
  const commit = (): void => {
    const typed = draftRef.current === null ? null : parseZoom(draftRef.current);

    if (typed !== null) {
      useViewStore.getState().zoomTo(typed);
    }

    edit(null);
  };

  /**
   * @description
   * Select the whole percentage when the field is entered, so that typing replaces it.
   * Until something is typed the field goes on showing the zoom, and leaving it changes nothing.
   *
   * @param event - The focus the field takes
   */
  const onFocus = (event: FocusEvent<HTMLInputElement>): void => {
    event.target.select();
  };

  /**
   * @description
   * Zoom to what was typed on Enter, and give up on it on Escape. Either way the field is left for the canvas, whose keys they are again.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event) || event.key === "Escape") {
      event.preventDefault();

      if (event.key === "Escape") {
        edit(null);
      }

      leaveField(event.currentTarget);
    }
  };

  return (
    <div className="flex items-center">
      <Tooltip>
        <TooltipTrigger
          render={(
            <Input
              aria-label={t("layout.zoomControl.zoom")}
              inputMode="decimal"
              spellCheck={false}
              autoComplete="off"
              value={draft ?? zoom}
              className="relative h-6 w-12 rounded-r-none border-transparent bg-transparent pr-0.5 pl-1 text-right text-xs leading-6 tabular-nums hover:border-transparent hover:bg-muted focus:bg-stage focus-visible:z-10"
              onChange={(event: ChangeEvent<HTMLInputElement>) => edit(event.target.value)}
              onFocus={onFocus}
              onKeyDown={onKeyDown}
              onBlur={commit}
            />
          )}
        />

        <TooltipContent>{t("layout.zoomControl.zoom")}</TooltipContent>
      </Tooltip>

      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={(
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-sm" aria-label={t("layout.zoomControl.zoomMenu")} className="relative -ml-px rounded-l-none focus-visible:z-10" />}
              />
            )}
          >
            <ChevronDown className="size-3.5" />
          </TooltipTrigger>

          <TooltipContent align="end">{t("layout.zoomControl.zoomMenu")}</TooltipContent>
        </Tooltip>

        <DropdownMenuContent align="end">
          <CommandMenuItem command={ECommand.ZOOM_IN}>
            <ZoomIn />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.ZOOM_OUT}>
            <ZoomOut />
          </CommandMenuItem>

          <DropdownMenuSeparator />

          <CommandMenuItem command={ECommand.ZOOM_ACTUAL}>
            <Percent />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.ZOOM_FIT}>
            <Maximize />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.ZOOM_SELECTION}>
            <SquareDashedMousePointer />
          </CommandMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default ZoomControl;
