import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EAway } from "../../../core/enums/away.enum.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import StageBar from "./StageBar.tsx";



describe("the bar over the stage", () => {
  it("should have the layers at its start, then the tabs and what starts a project, and the HUD, the code, the screen, the zoom and the properties at its end", () => {
    render(<TooltipProvider><StageBar /></TooltipProvider>);

    const names = [...document.querySelectorAll("[data-area=stage-bar] :is(button, input, [role=tab])")].map(control => control.getAttribute("aria-label") ?? control.textContent);

    expect(names).toEqual([
      "Toggle layers panel",
      "Untitled",
      "New project",
      "HUD",
      "Code",
      "Target screen1920 × 1080",
      "Zoom",
      "Zoom menu",
      "Toggle properties panel",
    ]);
  });

  it("should toggle each panel from its button, which shows whether the panel is open", () => {
    render(<TooltipProvider><StageBar /></TooltipProvider>);

    const layers = screen.getByRole("button", { name: "Toggle layers panel" });
    const properties = screen.getByRole("button", { name: "Toggle properties panel" });

    expect([layers, properties].map(button => button.getAttribute("aria-pressed"))).toEqual(["true", "true"]);

    fireEvent.click(properties);

    expect(useSettingsStore.getState().settings.panels.properties.collapsed).toBe(true);
    expect([layers, properties].map(button => button.getAttribute("aria-pressed"))).toEqual(["true", "false"]);
  });

  it("should have the tabs alone at hand while another window has the project", () => {
    render(<TooltipProvider><StageBar /></TooltipProvider>);
    act(() => useProjectStore.getState().leave(EAway.ELSEWHERE));

    expect(screen.getByRole("tablist").closest("[inert]")).toBeNull();
    expect(document.querySelectorAll("[data-area=stage-bar] [inert] button")).toHaveLength(7 - 1);
  });
});
