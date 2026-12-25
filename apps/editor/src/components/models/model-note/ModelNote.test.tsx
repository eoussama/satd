import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { askForCustomFiles } from "../../../core/custom/custom.helper.ts";
import { EPreviewLack } from "../../../core/enums/preview-lack.enum.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { usePreviewStore } from "../../../state/preview.state.ts";
import { createCustom } from "../../../test/custom.ts";
import ModelNote from "./ModelNote.tsx";



vi.mock("../../../core/game/game.helper.ts", () => ({ bringFolderBack: vi.fn(async () => {}) }));
vi.mock("../../../core/custom/custom.helper.ts", () => ({ askForCustomFiles: vi.fn(async () => {}) }));

describe("what is said of the picture of a model", () => {
  it("should be nothing while the picture is on its way, and when it is the model as the game shows it", () => {
    render(<ModelNote id="a" model={411} />);
    expect(screen.queryByRole("status")).toBeNull();

    act(() => usePreviewStore.getState().note("a", { model: 411, lack: null, reasons: [] }));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("should be each thing there is to say, of its own TextDraw alone", () => {
    render(<ModelNote id="a" model={411} />);
    act(() => {
      usePreviewStore.getState().note("a", { model: 12345, lack: null, reasons: ["No model has the number 12345.", "It is a placeholder."] });
      usePreviewStore.getState().note("b", { model: 7, lack: null, reasons: ["Another."] });
    });

    expect(Array.from(screen.getByRole("status").children, child => child.textContent)).toEqual(["No model has the number 12345.", "It is a placeholder."]);
  });

  it("should offer to bring the folder back where that would help, and not where it would not", () => {
    render(<ModelNote id="a" model={411} />);
    act(() => usePreviewStore.getState().note("a", { model: 411, lack: EPreviewLack.MISSING, reasons: ["Not there."] }));
    expect(screen.queryByRole("button")).toBeNull();

    act(() => usePreviewStore.getState().note("a", { model: 411, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] }));
    expect(screen.getByRole("button", { name: "Bring the folder back" })).toBeTruthy();
  });

  it("should ask for the files of a custom model this browser does not have them of, right there", () => {
    useCustomStore.getState().open([createCustom(-2000)]);
    render(<ModelNote id="a" model={-2000} />);
    act(() => usePreviewStore.getState().note("a", { model: -2000, lack: null, reasons: ["Its files are not in this browser."] }));
    expect(screen.queryByRole("button")).toBeNull();

    act(() => useCustomStore.getState().settle([{ model: -2000, isMissing: true, problem: null }]));
    fireEvent.click(screen.getByRole("button", { name: "Give its files" }));
    expect(askForCustomFiles).toHaveBeenCalledExactlyOnceWith(createCustom(-2000));
  });
});
