import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { MODELS_PART } from "../../../core/consts/part.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { MIXED } from "../../../core/properties/mixed.helper.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ModelPicker from "./ModelPicker.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));

describe("the model picker", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await MODELS_PART.load());

  it("should be called by the model that is set, by what the game calls it once that is known, or by the lack of a name", () => {
    const { rerender } = render(<TooltipProvider><ModelPicker value={411} onPick={() => {}} /></TooltipProvider>);

    expect(screen.getByRole("button").textContent).toBe("Infernus");

    rerender(<TooltipProvider><ModelPicker value={1500} onPick={() => {}} /></TooltipProvider>);
    expect(screen.getByRole("button").textContent).toBe("No name");

    act(() => useModelStore.getState().take(new Map([[1500, "test_crate"]])));
    expect(screen.getByRole("button").textContent).toBe("test_crate");

    rerender(<TooltipProvider><ModelPicker value={MIXED} onPick={() => {}} /></TooltipProvider>);
    expect(screen.getByRole("button").textContent).toBe("Mixed");
  });

  it("should open every model in a dialog, hand over the one that is picked, and close", async () => {
    const onPick = vi.fn();

    render(<TooltipProvider><ModelPicker value={446} onPick={onPick} /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Pick a model: Squalo" }));
    expect(screen.getByRole("dialog", { name: "Pick a model" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Predator (430)" }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith(430);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("should open when the properties are asked for a model, where it is told to", () => {
    render(<TooltipProvider><ModelPicker value={411} onPick={() => {}} /></TooltipProvider>);
    act(() => usePropertiesStore.getState().ask(EAsk.MODEL));

    expect(screen.queryByRole("dialog")).toBeNull();

    cleanup();
    render(<TooltipProvider><ModelPicker value={411} asks={EAsk.MODEL} onPick={() => {}} /></TooltipProvider>);

    expect(screen.getByRole("dialog", { name: "Pick a model" })).toBeTruthy();
  });
});
