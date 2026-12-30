import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EHalf } from "../../../core/enums/half.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SideHalves from "./SideHalves.tsx";



describe("the halves of the side panel", () => {
  it("should be the properties over the layers, both of them always there", () => {
    render(<TooltipProvider><SideHalves /></TooltipProvider>);

    const list = (): Array<string | null> => screen.getAllByRole("complementary").map(half => half.getAttribute("aria-label"));

    expect(list()).toEqual(["Properties", "Layers"]);

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES }));

    expect(list()).toEqual(["Properties", "Layers"]);
  });

  it("should give the one that is collapsed no more than its header, and the other the rest", () => {
    render(<TooltipProvider><SideHalves /></TooltipProvider>);

    const halves = document.querySelector("[data-slot=halves]");

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS }));

    expect(halves?.classList.contains("grid-rows-[minmax(0,1fr)_auto]")).toBe(true);

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES }));

    expect(halves?.classList.contains("grid-rows-[auto_minmax(0,1fr)]")).toBe(true);
  });
});
