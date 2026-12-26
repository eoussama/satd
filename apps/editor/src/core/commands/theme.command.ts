import type { TCommand } from "../enums/command.enum.ts";
import type { TTheme } from "../enums/theme.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";



/**
 * @description
 * Make the command that gives the editor a theme. It is a setting, and stays as it was left.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param theme - The theme it gives
 * @returns The command
 */
function createTheme(id: TCommand, title: string, theme: TTheme): ICommand {
  return {
    id,
    title,
    group: ECommandGroup.VIEW,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => true,
    run: () => useSettingsStore.getState().setEditor({ theme }),
  };
}

/**
 * @description
 * The commands that make the editor dark, light, or as the system is
 */
export const THEME_COMMANDS: ReadonlyArray<ICommand> = [
  createTheme(ECommand.THEME_AUTO, "Auto theme", ETheme.AUTO),
  createTheme(ECommand.THEME_DARK, "Dark theme", ETheme.DARK),
  createTheme(ECommand.THEME_LIGHT, "Light theme", ETheme.LIGHT),
];
