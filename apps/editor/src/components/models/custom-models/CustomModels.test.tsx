import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { requestModelNames } from "../../../core/model/name.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CustomModels from "./CustomModels.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));
vi.mock("../../../core/model/name.helper.ts", () => ({ requestModelNames: vi.fn(), getModelName: () => null }));

describe("the custom models of the project", () => {
  it("should be listed over the form that adds one, with the names of the game asked for", () => {
    render(<TooltipProvider><CustomModels /></TooltipProvider>);

    expect(screen.getByText("This project has none.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Add a model" })).toBeTruthy();
    expect(requestModelNames).toHaveBeenCalledOnce();

    act(() => useCustomStore.getState().open([createCustom(-2000), createCustom(20001, 7)]));

    expect(within(screen.getByRole("list", { name: "Custom models" })).getAllByRole("listitem")).toHaveLength(2);
  });

  it("should have the form ask for the files of the model it is opened for", () => {
    useCustomStore.getState().open([createCustom(-2000)]);
    useDialogStore.getState().openCustoms(-2000);
    render(<TooltipProvider><CustomModels /></TooltipProvider>);

    expect(screen.getByRole("heading", { name: "Give the files of model -2000" })).toBeTruthy();
  });
});
