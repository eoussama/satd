import type { JSX } from "react";

import { t } from "@satd/language";
import { Fragment } from "react";
import { HUD_CLIENT_OPTIONS, HUD_GROUPS } from "../../../core/consts/hud.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandMenuCheckboxItem from "../../generic/command-menu-checkbox-item/CommandMenuCheckboxItem.tsx";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * The items of a menu of what the game and SA-MP show over the screen: each part to turn on and off by its command,
 * under the name of what shows it, all of them and none, and the client they are shown as.
 * They are for the inside of any menu, which stays open while parts are turned on, so that several take one visit.
 *
 * @returns The rendered items
 */
function HudItems(): JSX.Element {
  const client = useSettingsStore(state => state.settings.hud.client);
  const setHud = useSettingsStore(state => state.setHud);

  return (
    <>
      {HUD_GROUPS.map(({ name, offers }) => (
        <Fragment key={name}>
          <DropdownMenuGroup>
            <DropdownMenuLabel className="pl-8">{name}</DropdownMenuLabel>
            {offers.map(({ command }) => <CommandMenuCheckboxItem key={command} command={command} />)}
          </DropdownMenuGroup>

          <DropdownMenuSeparator />
        </Fragment>
      ))}

      <CommandMenuItem command={ECommand.SHOW_HUD} label={t("layout.hudItems.showAll")}><span className="size-4" /></CommandMenuItem>
      <CommandMenuItem command={ECommand.HIDE_HUD} label={t("layout.hudItems.hideAll")}><span className="size-4" /></CommandMenuItem>

      <DropdownMenuSeparator />

      <DropdownMenuRadioGroup value={client} onValueChange={picked => setHud({ client: picked })}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="pl-8">{t("layout.hudItems.client")}</DropdownMenuLabel>
          {HUD_CLIENT_OPTIONS.map(({ label, value }) => <DropdownMenuRadioItem key={value} value={value}>{label}</DropdownMenuRadioItem>)}
        </DropdownMenuGroup>
      </DropdownMenuRadioGroup>
    </>
  );
}

export default HudItems;
