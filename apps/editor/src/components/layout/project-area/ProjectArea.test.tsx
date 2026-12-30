import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EAway } from "../../../core/enums/away.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ProjectArea from "./ProjectArea.tsx";



describe("what lies between the panels", () => {
  it("should be the toolbox, as tall as all of it, and beside it the stage under its bar, which is what the tab shows with one project open too", () => {
    render(<TooltipProvider><ProjectArea /></TooltipProvider>);

    const stage = screen.getByRole("main");

    expect(screen.getAllByRole("tab")).toHaveLength(1);
    expect(screen.getByRole("tabpanel", { name: "Untitled" }).contains(stage)).toBe(true);
    expect(stage.previousElementSibling).toBeNull();
    expect(screen.getByRole("tabpanel").previousElementSibling?.contains(screen.getByRole("tablist"))).toBe(true);
    expect(screen.getByRole("tabpanel").parentElement?.previousElementSibling?.contains(screen.getByRole("toolbar", { name: "Tools" }))).toBe(true);
    expect(stage.nextElementSibling).toBeNull();
  });

  it("should be the same stage for every tab", () => {
    render(<TooltipProvider><ProjectArea /></TooltipProvider>);

    const stage = screen.getByRole("main");
    const [on] = useTabsStore.getState().tabs;

    act(() => useTabsStore.getState().arrange([on!, { ...on!, id: "other", name: "Other" }]));

    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByRole("main")).toBe(stage);
  });

  it("should have the code at the right of the stage once it is opened", () => {
    render(<TooltipProvider><ProjectArea /></TooltipProvider>);
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    expect(screen.getByRole("main").nextElementSibling?.contains(screen.getByRole("complementary", { name: "Text" }))).toBe(true);
  });

  it("should leave the tabs at hand while another window has the project, and nothing of the stage", () => {
    render(<TooltipProvider><ProjectArea /></TooltipProvider>);

    const [on] = useTabsStore.getState().tabs;

    act(() => {
      useTabsStore.getState().arrange([on!, { ...on!, id: "other", name: "Other" }]);
      useProjectStore.getState().leave(EAway.TAKEN);
    });

    expect(screen.getByRole("main").closest("[inert]")).not.toBeNull();
    expect(screen.getByRole("toolbar", { name: "Tools" }).closest("[inert]")).not.toBeNull();
    expect(screen.getByRole("tablist").closest("[inert]")).toBeNull();
  });
});
