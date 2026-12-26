import type { TTheme } from "../../../core/enums/theme.enum.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ETheme } from "../../../core/enums/theme.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { DropdownMenu, DropdownMenuContent } from "../../ui/dropdown-menu.tsx";
import ThemeMenu from "./ThemeMenu.tsx";



/**
 * @description
 * Render the menu of the themes in one that is open, and open it
 */
function open(): void {
  render(
    <DropdownMenu open>
      <DropdownMenuContent><ThemeMenu /></DropdownMenuContent>
    </DropdownMenu>,
  );
  fireEvent.click(screen.getByRole("menuitem", { name: "Theme" }));
}

describe("the menu of the themes", () => {
  it("should offer the three of them, with the one of the settings checked", () => {
    open();

    expect(screen.getAllByRole("menuitemradio").map(item => [item.textContent, item.getAttribute("aria-checked")])).toEqual([["Auto", "true"], ["Dark", "false"], ["Light", "false"]]);
  });

  it.each<readonly [string, TTheme]>([
    ["Auto", ETheme.AUTO],
    ["Dark", ETheme.DARK],
    ["Light", ETheme.LIGHT],
  ])("should give the editor the theme that is picked, %s", (name, theme) => {
    useSettingsStore.getState().setEditor({ theme: theme === ETheme.DARK ? ETheme.LIGHT : ETheme.DARK });
    open();
    fireEvent.click(screen.getByRole("menuitemradio", { name }));

    expect(useSettingsStore.getState().settings.editor.theme).toBe(theme);
  });
});
