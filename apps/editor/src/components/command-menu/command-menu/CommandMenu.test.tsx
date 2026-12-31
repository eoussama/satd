import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { runCommand } from "../../../core/commands/command.helper.ts";
import { MENU_PART } from "../../../core/consts/part.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EPartFailure } from "../../../core/enums/part-failure.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { PartError } from "../../../core/errors/part.error.ts";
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

  describe("with keys that come before what it holds is there", () => {
    /**
     * @description
     * Open the menu, and find the field that stands in it until what it holds is there
     *
     * @returns The field
     */
    function openEarly(): HTMLInputElement {
      vi.spyOn(MENU_PART, "get").mockReturnValue(null);
      render(<TooltipProvider><CommandMenu /></TooltipProvider>);
      act(() => void runCommand(ECommand.COMMAND_MENU));

      return screen.getByRole<HTMLInputElement>("textbox", { name: "Command menu" });
    }

    it("should do what was typed as soon as it is there when Enter was pressed already, once", async () => {
      const waiting = openEarly();

      fireEvent.change(waiting, { target: { value: "new b" } });

      expect(fireEvent.keyDown(waiting, { key: "Enter" })).toBe(false);
      expect(waiting.readOnly).toBe(true);

      fireEvent.keyDown(waiting, { key: "Enter" });
      fireEvent.keyDown(waiting, { key: "ArrowDown" });

      await waitFor(() => expect(useDialogStore.getState().menu).toBe(false), { timeout: 15_000 });

      expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    });

    it("should go as many rows down and up as was pressed, and from the first again once something else is typed", async () => {
      const waiting = openEarly();

      fireEvent.keyDown(waiting, { key: "ArrowDown" });
      fireEvent.change(waiting, { target: { value: "new" } });
      fireEvent.keyDown(waiting, { key: "ArrowDown" });
      fireEvent.keyDown(waiting, { key: "ArrowDown" });
      fireEvent.keyDown(waiting, { key: "ArrowUp" });

      const field = await screen.findByRole("combobox", { name: "Command menu" }, { timeout: 15_000 });
      const rows = await screen.findAllByRole("option");

      await waitFor(() => expect(field.getAttribute("aria-activedescendant")).toBe(rows[1]!.id));
      expect(useDialogStore.getState().menu).toBe(true);
    });

    it("should go on where the caret is in what was typed", async () => {
      const waiting = openEarly();

      fireEvent.change(waiting, { target: { value: "newbox" } });
      waiting.setSelectionRange(3, 3);

      const field = await screen.findByRole<HTMLInputElement>("combobox", { name: "Command menu" }, { timeout: 15_000 });

      expect(document.activeElement).toBe(field);
      expect([field.selectionStart, field.selectionEnd]).toEqual([3, 3]);
    });

    it("should close with Escape at once, and with the second one after Enter, since the first is for what that did", async () => {
      const waiting = openEarly();

      fireEvent.change(waiting, { target: { value: "new b" } });
      fireEvent.keyDown(waiting, { key: "Enter" });
      fireEvent.keyDown(waiting, { key: "Escape" });
      expect(useDialogStore.getState().menu).toBe(true);
      fireEvent.pointerDown(waiting);
      expect(waiting.readOnly).toBe(false);
      fireEvent.keyDown(waiting, { key: "Escape" });
      expect(useDialogStore.getState().menu).toBe(false);
      await act(async () => {});
      expect(useToolStore.getState().tool).toBeNull();
    });

    it("should leave the keys of shortcuts and those that only compose a character alone", () => {
      const waiting = openEarly();

      expect(fireEvent.keyDown(waiting, { key: "Enter", ctrlKey: true })).toBe(true);
      expect(fireEvent.keyDown(waiting, { key: "Enter", isComposing: true })).toBe(true);
      expect(fireEvent.keyDown(waiting, { key: "a" })).toBe(true);
      expect(waiting.readOnly).toBe(false);
    });

    it("should not do it any more once it could not be loaded, which was told", async () => {
      const load = vi.spyOn(MENU_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
      const waiting = openEarly();

      fireEvent.change(waiting, { target: { value: "new b" } });
      fireEvent.keyDown(waiting, { key: "Enter" });

      fireEvent.click(await screen.findByRole("button", { name: /again/i }));
      await screen.findByRole("combobox", { name: "Command menu" }, { timeout: 15_000 });

      expect(load).toHaveBeenCalledTimes(2);
      expect(useDialogStore.getState().menu).toBe(true);
      expect(useToolStore.getState().tool).toBeNull();
    });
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
