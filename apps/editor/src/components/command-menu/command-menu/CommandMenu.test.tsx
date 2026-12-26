import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { runCommand } from "../../../core/commands/command.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CommandMenu from "./CommandMenu.tsx";



describe("the command menu", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(390);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should take what is typed before what it holds is there, and go on from it", async () => {
    render(<TooltipProvider><CommandMenu /></TooltipProvider>);
    act(() => void runCommand(ECommand.COMMAND_MENU));

    const waiting = screen.getByRole("textbox", { name: "Command menu" });

    fireEvent.change(waiting, { target: { value: "new b" } });

    const field = await screen.findByRole("combobox", { name: "Command menu" }, { timeout: 15_000 });

    expect((field as HTMLInputElement).value).toBe("new b");

    fireEvent.keyDown(field, { key: "Enter" });

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    expect(useDialogStore.getState().menu).toBe(false);
  });

  it("should have it told what was done once it is gone, and give the focus back", async () => {
    render(
      <TooltipProvider>
        <button type="button">Before</button>
        <CommandMenu />
      </TooltipProvider>,
    );
    screen.getByRole("button", { name: "Before" }).focus();
    act(() => void runCommand(ECommand.COMMAND_MENU));

    const field = await screen.findByRole("combobox", { name: "Command menu" }, { timeout: 15_000 });

    expect(document.activeElement).toBe(field);

    fireEvent.change(field, { target: { value: "150%" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(() => expect(screen.queryByRole("combobox")).toBeNull());

    expect(document.activeElement?.textContent).toBe("Before");
    expect(useAnnounceStore.getState().done).toBe("Zoom: 150%");
  });

  it("should open with nothing typed, however soon after it was closed", async () => {
    render(<TooltipProvider><CommandMenu /></TooltipProvider>);
    act(() => void runCommand(ECommand.COMMAND_MENU));

    const field = await screen.findByRole("combobox", { name: "Command menu" }, { timeout: 15_000 });

    fireEvent.change(field, { target: { value: "grid" } });
    act(() => void runCommand(ECommand.COMMAND_MENU));
    act(() => void runCommand(ECommand.COMMAND_MENU));

    expect(screen.getByRole<HTMLInputElement>("combobox", { name: "Command menu" }).value).toBe("");
  });
});
