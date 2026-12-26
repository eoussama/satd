import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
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

    expect((await screen.findByRole("button", { name: "Sultan 560" })).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.PREVIEW, picker: null, picked: { preview: 560 } });
  });

  it("should lead to the custom models of the project, and give way to them", async () => {
    act(() => useToolStore.getState().openPicker(ETextDrawKind.PREVIEW));
    fireEvent.click(await screen.findByRole("button", { name: "Custom models" }));

    expect(useDialogStore.getState().customs).toBe(true);
    expect(useToolStore.getState().picker).toBeNull();
  });
});
