import type { JSX, ReactNode } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { Undo2 } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { addNewTextDraw } from "../../../core/commands/create.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { DropdownMenu, DropdownMenuContent } from "../../ui/dropdown-menu.tsx";
import CommandMenuItem from "./CommandMenuItem.tsx";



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

describe("the command menu item", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should show the icon it is given, the title of its command and its shortcut", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    render(<Menu><CommandMenuItem command={ECommand.SELECT_ALL}><Undo2 data-testid="icon" /></CommandMenuItem></Menu>);

    const item = screen.getByRole("menuitem", { name: /Select all/ });

    expect(item.contains(screen.getByTestId("icon"))).toBe(true);
    expect(item.textContent).toBe("Select allCtrl+A");
  });

  it("should write the shortcut the way Apple's platforms do, on one of them", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    render(<Menu><CommandMenuItem command={ECommand.SELECT_ALL}><Undo2 /></CommandMenuItem></Menu>);

    expect(screen.getByRole("menuitem").textContent).toBe("Select all⌘A");
  });

  it("should show no shortcut for a command without one", () => {
    render(<Menu><CommandMenuItem command={ECommand.TOGGLE_SCOPE}><Undo2 /></CommandMenuItem></Menu>);

    expect(screen.getByRole("menuitem").textContent).toBe("Change scope");
  });

  it("should say the label it is given in place of the title of its command", () => {
    render(<Menu><CommandMenuItem command={ECommand.TOGGLE_SCOPE} label="Make global"><Undo2 /></CommandMenuItem></Menu>);

    expect(screen.getByRole("menuitem").textContent).toBe("Make global");
  });

  it("should be red where its command takes something away, and not unless it is told", () => {
    render(
      <Menu>
        <CommandMenuItem command={ECommand.DELETE} isDestructive><Undo2 /></CommandMenuItem>
        <CommandMenuItem command={ECommand.SELECT_ALL}><Undo2 /></CommandMenuItem>
      </Menu>,
    );

    expect(screen.getAllByRole("menuitem").map(item => item.dataset.variant)).toEqual(["destructive", "default"]);
  });

  it("should be disabled while its command is not available, and enabled as soon as it is", () => {
    render(<Menu><CommandMenuItem command={ECommand.UNDO}><Undo2 /></CommandMenuItem></Menu>);

    expect(screen.getByRole("menuitem").getAttribute("aria-disabled")).toBe("true");

    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    expect(screen.getByRole("menuitem").getAttribute("aria-disabled")).not.toBe("true");
  });

  it("should run its command when it is clicked", () => {
    render(<Menu><CommandMenuItem command={ECommand.NEW_TEXTDRAW}><Undo2 /></CommandMenuItem></Menu>);

    fireEvent.click(screen.getByRole("menuitem", { name: /^New text/ }));

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.TEXT);
  });

  it("should run nothing when it is clicked while disabled", () => {
    render(<Menu><CommandMenuItem command={ECommand.UNDO}><Undo2 /></CommandMenuItem></Menu>);

    const { history } = useDocumentStore.getState();

    fireEvent.click(screen.getByRole("menuitem"));

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
