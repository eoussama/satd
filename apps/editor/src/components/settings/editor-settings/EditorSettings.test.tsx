import { EScope } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SCREEN_MIN } from "../../../core/consts/screen.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../../../core/consts/settings.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { ETheme } from "../../../core/enums/theme.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { pickOption } from "../../../test/select.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import EditorSettings from "./EditorSettings.tsx";



vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof import("../../../core/consts/scene.const.ts")>(),
  SCENES: (await import("../../../test/scenes.ts")).TEST_SCENES,
}));

/**
 * @description
 * Render the editor section
 */
function mount(): void {
  render(
    <TooltipProvider>
      <EditorSettings />
    </TooltipProvider>,
  );
}

/**
 * @description
 * Type a number in a field of the section, and press Enter
 *
 * @param name - What the field is called
 * @param value - What to type
 */
function type(name: string, value: string): void {
  const field = screen.getByRole("spinbutton", { name });

  fireEvent.change(field, { target: { value } });
  fireEvent.keyDown(field, { key: "Enter" });
}

describe("the editor section of the settings", () => {
  it("should show the three themes at once, first of all, with the one the editor has pressed", () => {
    mount();

    const themes = within(screen.getByRole("group", { name: "Theme" })).getAllByRole("button");

    expect(screen.getAllByRole("heading")[0]?.textContent).toBe("Appearance");
    expect(themes.map(theme => [theme.textContent, theme.getAttribute("aria-pressed")])).toEqual([["Auto", "true"], ["Dark", "false"], ["Light", "false"]]);
    expect(screen.getByText("Auto follows your system as it turns dark or light.")).toBeDefined();
  });

  it("should give the editor the theme that is clicked, and leave it with one when that is clicked again", () => {
    mount();

    const light = screen.getByRole("button", { name: "Light" });

    fireEvent.click(light);
    expect(useSettingsStore.getState().settings.editor.theme).toBe(ETheme.LIGHT);
    expect(light.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(light);
    expect(useSettingsStore.getState().settings.editor.theme).toBe(ETheme.LIGHT);
    expect(light.getAttribute("aria-pressed")).toBe("true");
  });

  it("should show the screen a new project starts with, and its shape", () => {
    mount();

    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Default screen width" }).value).toBe("1920");
    expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Default screen height" }).value).toBe("1080");
    expect(screen.getByText(/Its shape is 16:9\./)).toBeDefined();
  });

  it("should set the screen a new project starts with, and leave the one of the open project alone", () => {
    mount();
    type("Default screen width", "1280");
    type("Default screen height", "720");

    expect(useSettingsStore.getState().settings.editor.screen).toEqual({ width: 1280, height: 720 });
    expect(useViewStore.getState().screen).toEqual(DEFAULT_EDITOR_SETTINGS.screen);
  });

  it("should keep the screen within what a screen can be", () => {
    mount();
    type("Default screen width", "3");

    expect(useSettingsStore.getState().settings.editor.screen.width).toBe(SCREEN_MIN.width);
  });

  it("should set the server the code of a new project is for, and leave the one of the open project alone", () => {
    mount();

    const servers = within(screen.getByRole("group", { name: "Server" }));

    expect(servers.getAllByRole("button").map(server => [server.textContent, server.getAttribute("aria-pressed")])).toEqual([["open.mp", "true"], ["SA-MP", "false"]]);

    fireEvent.click(servers.getByRole("button", { name: "SA-MP" }));
    fireEvent.click(servers.getByRole("button", { name: "SA-MP" }));

    expect(useSettingsStore.getState().settings.editor.server).toBe(EPawnTarget.SAMP);
    expect(servers.getByRole("button", { name: "SA-MP" }).getAttribute("aria-pressed")).toBe("true");
    expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.OPEN_MP);
  });

  it("should set what lies behind a new project, and black again", () => {
    mount();

    expect(screen.getByRole("combobox", { name: "Background" }).textContent).toBe("Black");

    pickOption("Background", "Desert base");

    expect(useSettingsStore.getState().settings.editor.scene).toBe("base");
    expect(screen.getByRole("combobox", { name: "Background" }).textContent).toBe("Desert base");

    pickOption("Background", "Black");

    expect(useSettingsStore.getState().settings.editor.scene).toBeNull();
  });

  it("should set the scope a new TextDraw starts with", () => {
    mount();

    expect(screen.getByRole("combobox", { name: "Scope" }).textContent).toBe("Global");

    pickOption("Scope", "Per-player");

    expect(useSettingsStore.getState().settings.editor.scope).toBe(EScope.PLAYER);
  });

  it("should leave out of the properties what the game ignores until it is asked to show it", () => {
    mount();

    const shown = screen.getByRole("switch", { name: "Show what the game ignores" });

    expect(shown.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(shown);

    expect(useSettingsStore.getState().settings.editor.showIgnored).toBe(true);
    expect(shown.getAttribute("aria-checked")).toBe("true");
  });

  it("should show what the editor asks before doing, and turn each on and off by itself", () => {
    mount();

    expect(screen.getByRole("switch", { name: "Ask before deleting a project" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: "Ask before leaving unsaved changes" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: "Ask before resetting" }).getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByRole("switch", { name: "Ask before deleting a project" }));
    fireEvent.click(screen.getByRole("switch", { name: "Ask before resetting" }));

    expect(useSettingsStore.getState().settings.editor.confirmations).toEqual({ deleteProject: false, leaveFile: true, resetSettings: false });
  });

  it("should start the setup and the tour again from its last group, each from a button that says which and has the word it shows in its name", async () => {
    useDialogStore.getState().openSettings();
    mount();

    expect(screen.getAllByRole("heading").at(-1)?.textContent).toBe("First steps");
    expect(screen.getByRole("group", { name: "Set up SATD again", description: "The server, the theme, the background and what the game shows, then your game's files." })).toBeDefined();
    expect(screen.getByRole("group", { name: "Take the tour", description: "Five short steps through the editor." })).toBeDefined();

    const setup = screen.getByRole("button", { name: "Start the setup again" });
    const tour = screen.getByRole("button", { name: "Start the tour" });

    expect([setup.textContent, tour.textContent]).toEqual(["Start", "Start"]);

    fireEvent.click(setup);
    await waitFor(() => expect(useDialogStore.getState()).toMatchObject({ dialog: EDialog.SETUP, settings: false }));

    useDialogStore.getState().closeDialog();
    fireEvent.click(tour);
    await waitFor(() => expect(useDialogStore.getState().tour).toBe(0));
  });
});
