import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EPreviewLack } from "../../../core/enums/preview-lack.enum.ts";
import { usePreviewStore } from "../../../state/preview.state.ts";
import ModelNote from "./ModelNote.tsx";



vi.mock("../../../core/game/game.helper.ts", () => ({ bringFolderBack: vi.fn(async () => {}) }));

describe("what is said of the picture of a model", () => {
  it("should be nothing while the picture is on its way, and when it is the model as the game shows it", () => {
    render(<ModelNote id="a" />);
    expect(screen.queryByRole("status")).toBeNull();

    act(() => usePreviewStore.getState().note("a", { model: 411, lack: null, reasons: [] }));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("should be each thing there is to say, of its own TextDraw alone", () => {
    render(<ModelNote id="a" />);
    act(() => {
      usePreviewStore.getState().note("a", { model: 12345, lack: null, reasons: ["No model has the number 12345.", "It is a placeholder."] });
      usePreviewStore.getState().note("b", { model: 7, lack: null, reasons: ["Another."] });
    });

    expect(Array.from(screen.getByRole("status").children, child => child.textContent)).toEqual(["No model has the number 12345.", "It is a placeholder."]);
  });

  it("should offer to bring the folder back where that would help, and not where it would not", () => {
    render(<ModelNote id="a" />);
    act(() => usePreviewStore.getState().note("a", { model: 411, lack: EPreviewLack.MISSING, reasons: ["Not there."] }));
    expect(screen.queryByRole("button")).toBeNull();

    act(() => usePreviewStore.getState().note("a", { model: 411, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] }));
    expect(screen.getByRole("button", { name: "Bring the folder back" })).toBeTruthy();
  });
});
