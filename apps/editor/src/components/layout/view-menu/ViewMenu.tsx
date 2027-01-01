import type { JSX } from "react";

import { t } from "@satd/language";
import { ChevronDown, Grid3x3, Play, Search, SeparatorHorizontal, SeparatorVertical, Trash2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { GRID_SIZES } from "../../../core/consts/view.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EOutlineReason } from "../../../core/enums/outline-reason.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { EViewMode } from "../../../core/enums/view-mode.enum.ts";
import { readOutlineReason } from "../../../core/view/mode.helper.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { subscribeToStores } from "../../../state/stores.helper.ts";
import { useViewStore } from "../../../state/view.state.ts";
import CommandMenuCheckboxItem from "../../generic/command-menu-checkbox-item/CommandMenuCheckboxItem.tsx";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import ProjectsMenu from "../../tabs/projects-menu/ProjectsMenu.tsx";
import { Button } from "../../ui/button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import HudMenu from "../hud-menu/HudMenu.tsx";
import ThemeMenu from "../theme-menu/ThemeMenu.tsx";



/**
 * @description
 * The View menu of the top bar: how the TextDraws are shown, what is shown over the canvas beside the document and whether things snap,
 * which panels are open, and what the editor looks like.
 * The stage has two views, Game and Outline, and the one that shows is checked. They are switched here and by the shortcut
 * of the command that does, which the Outline view is listed with. While the game view cannot be shown it is off,
 * and the menu says what it is missing: the game's files, with the way to hand them over, WebGL2,
 * or a graphics card that paints.
 * Over all of it is the preview, which has the screen as a player sees it.
 * The grid, the rulers, the guides and snapping are each toggled by their command, and the size of the grid is picked from the ones offered.
 * A guide is made at a place that is typed in the command menu, and all of them are removed in one go.
 * The side panel, and the properties and the layers in it, are opened here, beside their buttons and their shortcuts, and so are the text and the Pawn code of the panel of the code.
 * What the game and SA-MP show over the screen is turned on and off in a menu of its own.
 * The theme of the editor is picked in a menu of its own, and so is another project to go to while several are open.
 * Under all of it is the command menu, which has everything these menus have.
 *
 * @returns The rendered button and its menu
 */
function ViewMenu(): JSX.Element {
  const gridSize = useViewStore(state => state.options.gridSize);
  const setGridSize = useViewStore(state => state.setGridSize);
  const reason = useSyncExternalStore(subscribeToStores, readOutlineReason);
  const outline = useCommand(ECommand.TOGGLE_OUTLINE);
  const mode = reason === null ? EViewMode.GAME : EViewMode.OUTLINE;

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" className="gap-1 px-2 text-foreground" />} />}>
          {t("layout.viewMenu.view")}
          <ChevronDown className="size-3.5 text-muted-foreground max-lg:hidden" />
        </TooltipTrigger>

        <TooltipContent>{t("layout.viewMenu.viewMenu")}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent className="min-w-52" finalFocus={() => !useDialogStore.getState().menu}>
        <CommandMenuItem command={ECommand.PREVIEW}>
          <Play />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuRadioGroup value={mode} onValueChange={next => next !== mode && outline.run()}>
          <DropdownMenuRadioItem value={EViewMode.GAME} disabled={!outline.available}>{t("layout.viewMenu.game")}</DropdownMenuRadioItem>

          <DropdownMenuRadioItem value={EViewMode.OUTLINE}>
            {t("layout.viewMenu.outline")}
            {outline.shortcut !== null && <DropdownMenuShortcut>{outline.shortcut}</DropdownMenuShortcut>}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>

        {reason === EOutlineReason.NO_GAME && (
          <DropdownMenuItem onClick={() => useDialogStore.getState().openSettings(ESettingsSection.GAME)}>
            <span className="size-4" />
            {t("layout.viewMenu.gameFiles")}
          </DropdownMenuItem>
        )}

        {reason === EOutlineReason.NO_WEBGL && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="ps-8">{t("layout.thisBrowserGivesNoWebgl2")}</DropdownMenuLabel>
          </DropdownMenuGroup>
        )}

        {reason === EOutlineReason.NOT_PAINTED && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="ps-8">{t("layout.theGraphicsCardPaintsNothingNow")}</DropdownMenuLabel>
          </DropdownMenuGroup>
        )}

        <DropdownMenuSeparator />

        <CommandMenuCheckboxItem command={ECommand.TOGGLE_GRID} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_RULERS} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_GUIDES} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_SNAPPING} />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Grid3x3 />
            {t("layout.viewMenu.gridSize")}
          </DropdownMenuSubTrigger>

          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={gridSize} onValueChange={setGridSize}>
              {GRID_SIZES.map(size => (
                <DropdownMenuRadioItem key={size} value={size} closeOnClick>
                  {t("common.units", { count: size })}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.NEW_HORIZONTAL_GUIDE} label={t("layout.newHorizontalGuide")}>
          <SeparatorHorizontal />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.NEW_VERTICAL_GUIDE} label={t("layout.newVerticalGuide")}>
          <SeparatorVertical />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.REMOVE_GUIDES}>
          <Trash2 />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuCheckboxItem command={ECommand.TOGGLE_SIDE} label={t("layout.viewMenu.sidePanel")} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_PROPERTIES} label={t("layout.viewMenu.properties")} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_LAYERS} label={t("layout.viewMenu.layers")} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_SHEET} label={t("layout.viewMenu.text")} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_PAWN} label={t("layout.viewMenu.pawnCode")} />

        <DropdownMenuSeparator />

        <HudMenu />
        <ProjectsMenu />
        <ThemeMenu />

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.COMMAND_MENU} label={t("layout.viewMenu.commandMenu")}>
          <Search />
        </CommandMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ViewMenu;
