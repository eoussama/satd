import type { JSX, ReactNode } from "react";

import { parseShortcut } from "@satd/keymap";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETheme } from "../../../core/enums/theme.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup } from "../../ui/dropdown-menu.tsx";
import CommandMenuRadioItem from "./CommandMenuRadioItem.tsx";



/**
 * @description
 * A menu that is open, with a group that has a value, for an item to be shown in
 *
 * @param props - The props of the menu
 * @param props.children - The items of the group
 * @param props.onOpenChange - What is called as the menu is to close
 * @returns The rendered menu
 */
function Menu(props: { children: ReactNode; onOpenChange?: (open: boolean) => void }): JSX.Element {
  return (
    <DropdownMenu open onOpenChange={props.onOpenChange}>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup value={ETheme.DARK}>{props.children}</DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

describe("the command menu radio item", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should show the title of its command, or what it is given in its place, and be checked while the group has its value", () => {
    render(
      <Menu>
        <CommandMenuRadioItem command={ECommand.THEME_DARK} value={ETheme.DARK} />
        <CommandMenuRadioItem command={ECommand.THEME_LIGHT} value={ETheme.LIGHT} label="Light" />
      </Menu>,
    );

    expect(screen.getAllByRole("menuitemradio").map(item => [item.textContent, item.getAttribute("aria-checked")])).toEqual([["Dark theme", "true"], ["Light", "false"]]);
  });

  it("should show the shortcut the user gave its command", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    render(<Menu><CommandMenuRadioItem command={ECommand.THEME_LIGHT} value={ETheme.LIGHT} label="Light" /></Menu>);

    const [, shortcut] = parseShortcut("alt+l");

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.THEME_LIGHT]: shortcut === null ? [] : [shortcut] }));

    expect(screen.getByRole("menuitemradio").textContent).toBe("LightAlt+L");
  });

  it("should run its command when it is clicked, and close the menu", () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();

    render(<Menu onOpenChange={onOpenChange}><CommandMenuRadioItem command={ECommand.THEME_LIGHT} value={ETheme.LIGHT} /></Menu>);
    fireEvent.click(screen.getByRole("menuitemradio"));

    expect(useSettingsStore.getState().settings.editor.theme).toBe(ETheme.LIGHT);
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([false]);
  });
});
