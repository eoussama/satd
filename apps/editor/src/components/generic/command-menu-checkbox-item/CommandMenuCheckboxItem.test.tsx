import type { JSX, ReactNode } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { EViewOption } from "../../../core/enums/view-option.enum.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { DropdownMenu, DropdownMenuContent } from "../../ui/dropdown-menu.tsx";
import CommandMenuCheckboxItem from "./CommandMenuCheckboxItem.tsx";



/**
 * @description
 * A menu that is open, for an item to be shown in
 *
 * @param props - The props of the menu
 * @param props.children - The items of the menu
 * @returns The rendered menu
 */
function Menu(props: { children: ReactNode }): JSX.Element {
  return (
    <DropdownMenu open>
      <DropdownMenuContent>{props.children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

describe("the command menu checkbox item", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should show the title of its command and its shortcut", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    render(<Menu><CommandMenuCheckboxItem command={ECommand.TOGGLE_RULERS} /></Menu>);

    expect(screen.getByRole("menuitemcheckbox", { name: /Rulers/ }).textContent).toBe("RulersShift+R");
  });

  it("should be called something else than its command where it is given a name", () => {
    render(<Menu><CommandMenuCheckboxItem command={ECommand.TOGGLE_SHEET} label="Text panel" /></Menu>);

    expect(screen.getByRole("menuitemcheckbox").textContent).toContain("Text panel");
  });

  it("should be checked while what its command toggles is on", () => {
    render(<Menu><CommandMenuCheckboxItem command={ECommand.TOGGLE_GRID} /></Menu>);

    expect(screen.getByRole("menuitemcheckbox").getAttribute("aria-checked")).toBe("false");

    act(() => useViewStore.getState().toggleOption(EViewOption.GRID));

    expect(screen.getByRole("menuitemcheckbox").getAttribute("aria-checked")).toBe("true");
  });

  it("should run its command when it is clicked, each time", () => {
    render(<Menu><CommandMenuCheckboxItem command={ECommand.TOGGLE_GRID} /></Menu>);

    fireEvent.click(screen.getByRole("menuitemcheckbox"));

    expect(useViewStore.getState().options.grid).toBe(true);

    fireEvent.click(screen.getByRole("menuitemcheckbox"));

    expect(useViewStore.getState().options.grid).toBe(false);
  });

  it("should leave the menu open when it is clicked, for the next thing to toggle", () => {
    render(<Menu><CommandMenuCheckboxItem command={ECommand.TOGGLE_GRID} /></Menu>);

    fireEvent.click(screen.getByRole("menuitemcheckbox"));

    expect(screen.getByRole("menu")).toBeDefined();
  });
});
