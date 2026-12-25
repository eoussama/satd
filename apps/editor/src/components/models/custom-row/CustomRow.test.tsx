import type { ICustomStatus } from "../../../core/types/custom.type.ts";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { removeCustom } from "../../../core/custom/custom.helper.ts";
import { watchPortrait } from "../../../core/model/portrait.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CustomRow from "./CustomRow.tsx";



vi.mock("../../../core/custom/custom.helper.ts", () => ({ removeCustom: vi.fn() }));
vi.mock("../../../core/model/portrait.helper.ts", () => ({ watchPortrait: vi.fn(() => () => {}) }));

const CHAIR = createCustom(-2000);
const onGive = vi.fn();

/**
 * @description
 * Render the row of the custom model
 *
 * @param status - How the model stands in this browser
 */
function row(status: Partial<ICustomStatus> = {}): void {
  useCustomStore.getState().open([CHAIR]);
  useCustomStore.getState().settle([{ model: -2000, isMissing: false, problem: null, ...status }]);
  render(<TooltipProvider><ul><CustomRow entry={CHAIR} onGive={onGive} /></ul></TooltipProvider>);
}

describe("a custom model in the list of them", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGameStore.getState().take(TEST_REPORT);
  });

  it("should say what it is called, its number, what it is based on and how large it is", () => {
    row();
    expect(screen.getByRole("listitem").textContent).toBe("model-2000-2000Object based on Model 1500, 30 bytes");

    act(() => useModelStore.getState().take(new Map([[1500, "test_crate"]])));
    expect(screen.getByText("Object based on test_crate (1500), 30 bytes")).toBeTruthy();
  });

  it("should show a picture of it, which takes the user's game", () => {
    row();
    expect(watchPortrait).toHaveBeenCalledWith(-2000, expect.any(Function));
  });

  it("should be taken out of the project, and be given other files", () => {
    row();
    fireEvent.click(screen.getByRole("button", { name: "Remove model-2000" }));
    fireEvent.click(screen.getByRole("button", { name: "Give model-2000 other files" }));

    expect(removeCustom).toHaveBeenCalledExactlyOnceWith(CHAIR);
    expect(onGive).toHaveBeenCalledOnce();
  });

  it("should ask for its files first when this browser does not have them", () => {
    row({ isMissing: true });
    expect(screen.getByText("This browser does not have its files.")).toBeTruthy();
    expect(watchPortrait).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Give its files" }));
    expect(onGive).toHaveBeenCalledOnce();
  });

  it("should say what keeps the game from making it", () => {
    row({ problem: "infernus (411) is no object of the map." });

    expect(screen.getByText("infernus (411) is no object of the map.")).toBeTruthy();
  });
});
