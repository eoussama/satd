import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EAway } from "../../../core/enums/away.enum.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ProjectArea from "./ProjectArea.tsx";



describe("what lies between the panels", () => {
  it("should be the stage alone while one project is open", () => {
    render(<TooltipProvider><ProjectArea /></TooltipProvider>);

    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("tabpanel")).toBeNull();
    expect(screen.getByRole("main")).toBeDefined();
  });

  it("should have the tabs over it once there are several, and be the same stage then, which is said to be what the tab shows", () => {
    render(<TooltipProvider><ProjectArea /></TooltipProvider>);

    const stage = screen.getByRole("main");
    const [on] = useTabsStore.getState().tabs;

    act(() => useTabsStore.getState().arrange([on!, { ...on!, id: "other", name: "Other" }]));

    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByRole("main")).toBe(stage);
    expect(screen.getByRole("tabpanel", { name: /^Untitled/ }).contains(stage)).toBe(true);
  });

  it("should leave the tabs at hand while another window has the project, and nothing of the stage", () => {
    render(<TooltipProvider><ProjectArea /></TooltipProvider>);

    const [on] = useTabsStore.getState().tabs;

    act(() => {
      useTabsStore.getState().arrange([on!, { ...on!, id: "other", name: "Other" }]);
      useProjectStore.getState().leave(EAway.TAKEN);
    });

    expect(screen.getByRole("main").closest("[inert]")).not.toBeNull();
    expect(screen.getByRole("tablist").closest("[inert]")).toBeNull();
  });
});
