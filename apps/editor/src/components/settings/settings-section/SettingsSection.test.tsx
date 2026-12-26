import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SettingsSection from "./SettingsSection.tsx";



describe("a section of the settings", () => {
  it("should show what it is told to, and something else for another", () => {
    const { rerender } = render(<TooltipProvider><SettingsSection section={ESettingsSection.SHORTCUTS} /></TooltipProvider>);

    expect(screen.getByRole("textbox", { name: "Search commands" })).toBeDefined();

    rerender(<TooltipProvider><SettingsSection section={ESettingsSection.CANVAS} /></TooltipProvider>);

    expect(screen.getByRole("switch", { name: "Show the grid" })).toBeDefined();
    expect(screen.queryByRole("textbox", { name: "Search commands" })).toBeNull();
  });
});
