import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SidePanel from "./SidePanel.tsx";



describe("the side panel", () => {
  it("should hold the properties and the layers, and go with both of them once it is closed", () => {
    render(<TooltipProvider><SidePanel /></TooltipProvider>);

    expect(screen.getAllByRole("complementary")).toHaveLength(2);

    act(() => useSettingsStore.getState().togglePanel(EPanel.SIDE));

    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.queryByRole("separator")).toBeNull();
  });
});
