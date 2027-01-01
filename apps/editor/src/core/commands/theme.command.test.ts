import type { TCommand } from "../enums/command.enum.ts";
import type { TTheme } from "../enums/theme.enum.ts";

import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { findCommand, runCommand } from "./command.helper.ts";
import { THEME_COMMANDS } from "./theme.command.ts";



describe("the theme commands", () => {
  it.each<readonly [TCommand, TTheme]>([
    [ECommand.THEME_LIGHT, ETheme.LIGHT],
    [ECommand.THEME_DARK, ETheme.DARK],
    [ECommand.THEME_AUTO, ETheme.AUTO],
  ])("should give the editor its theme with %s, and keep it in the settings", (command, theme) => {
    useSettingsStore.getState().setEditor({ theme: theme === ETheme.DARK ? ETheme.LIGHT : ETheme.DARK });

    expect(runCommand(command)).toBe(true);
    expect(useSettingsStore.getState().settings.editor.theme).toBe(theme);
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "null")).toMatchObject({ editor: { theme } });
  });

  it("should each be found by what it is called, and start with no shortcut", () => {
    expect(THEME_COMMANDS.map(({ title, shortcuts }) => [title, shortcuts])).toEqual([["Auto theme", []], ["Dark theme", []], ["Light theme", []]]);
    expect(findCommand("view.theme-light")?.title).toBe("Light theme");
  });
});
