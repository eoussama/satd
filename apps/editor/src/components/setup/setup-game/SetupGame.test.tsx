import { EPawnTarget } from "@satd/pawn";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as scenes from "../../../core/consts/scene.const.ts";
import { startProject } from "../../../core/project/session.helper.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SetupChoices from "./SetupChoices.tsx";



const { given } = vi.hoisted(() => ({ given: { scenes: [] as ReadonlyArray<unknown> } }));

vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof scenes>(),
  get SCENES() {
    return given.scenes;
  },
}));

/**
 * @description
 * Render the choices
 */
function mount(): void {
  render(<TooltipProvider><SetupChoices /></TooltipProvider>);
}

describe("what the setup asks", () => {
  afterEach(() => {
    given.scenes = [];
  });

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

  it("should leave the backgrounds out where the editor comes with no picture", () => {
    mount();

    expect(scenes.SCENES).toEqual([]);
    expect(screen.queryByRole("group", { name: "Background" })).toBeNull();
    expect(screen.getByRole("group", { name: "Theme" })).toBeDefined();
  });

  it("should have them where it comes with some", () => {
    given.scenes = [{ name: "desert", title: "Desert", words: "sand" }];
    mount();

    expect(within(screen.getByRole("group", { name: "Background" })).getAllByRole("button").map(tile => tile.getAttribute("aria-label"))).toEqual(["Black", "Desert"]);
  });
});
