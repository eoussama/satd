import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EAlignTarget } from "../../../core/enums/align-target.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { pickOption } from "../../../test/select.ts";
import AlignTarget from "./AlignTarget.tsx";



const NAME = "Align and space out";

describe("what is aligned to", () => {
  it("should be each other until the screen is picked, and stay as it was left", () => {
    render(<AlignTarget />);

    expect(screen.getByRole("combobox", { name: NAME }).textContent).toBe("to each other");

    pickOption(NAME, "to the screen");

    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SCREEN);

    pickOption(NAME, "to the screen");

    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SCREEN);
  });

  it("should follow the command that goes from one to the other", () => {
    render(<AlignTarget />);
    act(() => useSettingsStore.getState().setCanvas({ alignTo: EAlignTarget.SCREEN }));

    expect(screen.getByRole("combobox", { name: NAME }).textContent).toBe("to the screen");
  });
});
