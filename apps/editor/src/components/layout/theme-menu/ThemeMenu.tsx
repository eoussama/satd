import type { JSX } from "react";

import type { TCommand } from "../../../core/enums/command.enum.ts";
import type { TTheme } from "../../../core/enums/theme.enum.ts";

import { t } from "@satd/language";
import { SunMoon } from "lucide-react";
import { THEME_OPTIONS } from "../../../core/consts/setting-options.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETheme } from "../../../core/enums/theme.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandMenuRadioItem from "../../generic/command-menu-radio-item/CommandMenuRadioItem.tsx";
import { DropdownMenuRadioGroup, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * The command that gives the editor each theme
 */
const COMMANDS: Readonly<Record<TTheme, TCommand>> = {
  [ETheme.AUTO]: ECommand.THEME_AUTO,
  [ETheme.DARK]: ECommand.THEME_DARK,
  [ETheme.LIGHT]: ECommand.THEME_LIGHT,
};

/**
 * @description
 * The part of the view menu the theme of the editor is picked in: Auto, which goes by the system, Dark or Light.
 * The one the settings have is checked, and each is listed with its shortcut once it has one.
 *
 * @returns The rendered item, and the menu it opens
 */
function ThemeMenu(): JSX.Element {
  const theme = useSettingsStore(state => state.settings.editor.theme);

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <SunMoon />
        {t("layout.themeMenu.theme")}
      </DropdownMenuSubTrigger>

      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup value={theme}>
          {THEME_OPTIONS.map(({ value, label }) => <CommandMenuRadioItem key={value} command={COMMANDS[value]} value={value} label={label} />)}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export default ThemeMenu;
