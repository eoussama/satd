import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EHalf } from "../../../core/enums/half.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import HalfResizer from "./HalfResizer.tsx";



describe("the line between the halves of the side panel", () => {
  it("should be a separator that takes the focus, named after the two it parts", () => {
    render(<HalfResizer />);

    const line = screen.getByRole("separator", { name: "Resize properties and layers" });

    expect(line.getAttribute("aria-orientation")).toBe("horizontal");
    expect(line.tabIndex).toBe(0);
  });

  it("should say how the two share the panel, and keep saying it as that changes", () => {
    render(<HalfResizer />);

    const line = screen.getByRole("separator");
    const read = (): Array<string | null> => ["aria-valuenow", "aria-valuetext"].map(name => line.getAttribute(name));

    expect(read()).toEqual(["50", "Properties 50%, layers 50%"]);

    act(() => useSettingsStore.getState().setHalves({ share: 0.62 }));

    expect(read()).toEqual(["62", "Properties 62%, layers 38%"]);

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));

    expect(read()).toEqual(["100", "Layers collapsed"]);

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES }));

    expect(read()).toEqual(["0", "Properties collapsed"]);
  });

  it("should say in a tooltip how it is used, when it takes the focus", async () => {
    render(<HalfResizer />);
    fireEvent.focus(screen.getByRole("separator"));

    expect(await screen.findByText("Arrow keys move it too, and Enter evens them")).toBeDefined();
  });
});
