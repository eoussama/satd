import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { CUSTOM_MODELS_PART } from "../../../core/consts/part.const.ts";
import { requestModelNames } from "../../../core/model/name.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CustomDialog from "./CustomDialog.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));
vi.mock("../../../core/model/name.helper.ts", () => ({ requestModelNames: vi.fn(), getModelName: () => null }));

describe("the dialog of the custom models", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await CUSTOM_MODELS_PART.load());

  it("should show once it is opened, say that the project has none, and close", async () => {
    render(<TooltipProvider><CustomDialog /></TooltipProvider>);
    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => useDialogStore.getState().openCustoms());
    expect(within(screen.getByRole("dialog", { name: "Custom models" })).getByText("This project has none.")).toBeTruthy();
    expect(requestModelNames).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(useDialogStore.getState().customs).toBe(false);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("should list the custom models, and turn the form to the one that is to be given files", () => {
    useCustomStore.getState().open([createCustom(-2000), createCustom(20001, 7)]);
    useCustomStore.getState().settle([{ model: 20001, isMissing: true, problem: null }]);
    useDialogStore.getState().openCustoms();
    render(<TooltipProvider><CustomDialog /></TooltipProvider>);

    expect(within(screen.getByRole("list", { name: "Custom models" })).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Add a model" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Give its files" }));
    expect(screen.getByRole("heading", { name: "Give the files of model 20001" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("heading", { name: "Add a model" })).toBeTruthy();
  });

  it("should ask for the files of the model it is opened for", () => {
    useCustomStore.getState().open([createCustom(-2000)]);
    useDialogStore.getState().openCustoms(-2000);
    render(<TooltipProvider><CustomDialog /></TooltipProvider>);

    expect(screen.getByRole("heading", { name: "Give the files of model -2000" })).toBeTruthy();
  });
});
