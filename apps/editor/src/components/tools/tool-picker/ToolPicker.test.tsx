import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SPRITES_PART } from "../../../core/consts/part.const.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ToolPicker from "./ToolPicker.tsx";



describe("the picker beside the toolbox", () => {
  beforeEach(() => {
    render(
      <TooltipProvider>
        <div data-area="toolbox"><ToolPicker /></div>
        <div data-slot="canvas" tabIndex={0} />
      </TooltipProvider>,
    );
  });

  it("should have the tool draw the sprite that is picked, close, and give the keys to the canvas", async () => {
    act(() => {
      useToolStore.getState().take(ETextDrawKind.SPRITE);
      useToolStore.getState().openPicker(ETextDrawKind.SPRITE);
    });

    fireEvent.click(await screen.findByRole("button", { name: "LD_BEAT:cross" }));

    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.SPRITE, picker: null, picked: { sprite: "LD_BEAT:cross", preview: null } });
    await waitFor(() => expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]")));
  });

  it("should open on the model that was picked last, and leave the tool as it is when it is closed without picking", async () => {
    act(() => {
      useToolStore.getState().pick({ preview: 560 });
      useToolStore.getState().take(ETextDrawKind.PREVIEW);
      useToolStore.getState().openPicker(ETextDrawKind.PREVIEW);
    });

    expect((await screen.findByRole("button", { name: /^Saloons/ })).getAttribute("aria-current")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.PREVIEW, picker: null, picked: { preview: 560 } });
  });

  it("should open anew with nothing searched for and the keys in its search, however soon after something was picked", async () => {
    act(() => useToolStore.getState().openPicker(ETextDrawKind.SPRITE));
    await screen.findByRole("button", { name: "LD_BEAT:cross" });
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "beat:cross" } });
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
    expect(useToolStore.getState().picker).toBeNull();
    act(() => useToolStore.getState().openPicker(ETextDrawKind.SPRITE));

    const field = screen.getByRole<HTMLInputElement>("searchbox");

    expect(field.value).toBe("");
    await waitFor(() => expect(document.activeElement).toBe(field));
  });

  it("should go on where the caret is in what was typed before what it holds was there", async () => {
    vi.spyOn(SPRITES_PART, "get").mockReturnValue(null);
    act(() => useToolStore.getState().openPicker(ETextDrawKind.SPRITE));

    const waiting = screen.getByRole<HTMLInputElement>("searchbox");

    fireEvent.change(waiting, { target: { value: "beatcross" } });
    waiting.setSelectionRange(4, 6);
    await screen.findByRole("button", { name: "Game files" });

    const field = screen.getByRole<HTMLInputElement>("searchbox");

    expect(field).not.toBe(waiting);
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(["beatcross", 4, 6]);
    vi.restoreAllMocks();
  });

  it("should lead to the custom models of the project, and give way to them", async () => {
    act(() => useToolStore.getState().openPicker(ETextDrawKind.PREVIEW));
    fireEvent.click(await screen.findByRole("button", { name: "Custom models" }));

    expect(useDialogStore.getState().customs).toBe(true);
    expect(useToolStore.getState().picker).toBeNull();
  });
});
