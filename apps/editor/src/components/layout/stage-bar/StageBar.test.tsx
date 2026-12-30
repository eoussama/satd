import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EAway } from "../../../core/enums/away.enum.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import StageBar from "./StageBar.tsx";



describe("the bar over the stage", () => {
  it("should have the tabs and what starts a project, and at its end the HUD, the code, the screen and the zoom", () => {
    render(<TooltipProvider><StageBar /></TooltipProvider>);

    const names = [...document.querySelectorAll("[data-area=stage-bar] :is(button, input, [role=tab])")].map(control => control.getAttribute("aria-label") ?? control.textContent);

    expect(names).toEqual([
      "Untitled",
      "New project",
      "HUD",
      "Code",
      "Target screen1920 × 1080",
      "Zoom",
      "Zoom menu",
    ]);
  });

  it("should have the tabs alone at hand while another window has the project", () => {
    render(<TooltipProvider><StageBar /></TooltipProvider>);
    act(() => useProjectStore.getState().leave(EAway.ELSEWHERE));

    expect(screen.getByRole("tablist").closest("[inert]")).toBeNull();
    expect(document.querySelectorAll("[data-area=stage-bar] [inert] button")).toHaveLength(4);
  });
});
