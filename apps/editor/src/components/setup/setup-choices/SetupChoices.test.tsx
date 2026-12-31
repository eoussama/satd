import { EPawnTarget } from "@satd/pawn";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { startProject } from "../../../core/project/session.helper.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SetupChoices from "./SetupChoices.tsx";



/**
 * @description
 * Render the choices
 */
function mount(): void {
  render(<TooltipProvider><SetupChoices /></TooltipProvider>);
}

describe("what the setup asks", () => {
  it("should have the server the settings say pressed, and set the one that is clicked, for the new project behind it as well", () => {
    startProject();
    mount();

    const servers = within(screen.getByRole("group", { name: "Server" }));
    const samp = servers.getByRole("button", { name: "SA-MP" });

    expect(servers.getByRole("button", { name: "open.mp" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(samp);
    fireEvent.click(samp);

    expect(samp.getAttribute("aria-pressed")).toBe("true");
    expect(useSettingsStore.getState().settings.editor.server).toBe(EPawnTarget.SAMP);
    expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.SAMP);
  });

  it("should have what a project can lie over, whether the editor comes with pictures or not", () => {
    mount();

    expect(within(screen.getByRole("group", { name: "Background" })).getByRole("button", { name: "Checkerboard" })).toBeDefined();
    expect(screen.getByRole("group", { name: "Theme" })).toBeDefined();
  });
});
