import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_BACKGROUND, NEW_PICTURE_ID } from "../../../core/consts/background.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { writePicture } from "../../../core/storage/pictures.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { pickOption } from "../../../test/select.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import BackgroundSetting from "./BackgroundSetting.tsx";



const PICTURE = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof import("../../../core/consts/scene.const.ts")>(),
  SCENES: (await import("../../../test/scenes.ts")).TEST_SCENES,
}));

/**
 * @description
 * Render the row
 */
function mount(): void {
  render(<TooltipProvider><BackgroundSetting /></TooltipProvider>);
}

/**
 * @description
 * Read what new projects are laid over
 *
 * @returns What the settings say
 */
function read(): unknown {
  return useSettingsStore.getState().settings.editor.background;
}

describe("what lies behind new projects, in the settings", () => {
  beforeEach(() => vi.stubGlobal("indexedDB", createFakeIndexedDb().factory));

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be black as it comes, and be all a project can lie over, with nothing of the open project changed", () => {
    mount();

    expect(screen.getByRole("combobox", { name: "Background" }).textContent).toBe("Black");

    fireEvent.click(screen.getByRole("combobox", { name: "Background" }));

    expect(screen.getAllByRole("option").map(option => option.textContent)).toEqual(["Black", "White", "Color", "Checkerboard", "Desert", "Desert base", "Your own picture"]);

    fireEvent.click(screen.getByRole("combobox", { name: "Background" }));
    pickOption("Background", "Desert base");

    expect(read()).toEqual({ kind: EBackground.PICTURE, color: DEFAULT_BACKGROUND.color, scene: "base" });
    expect(screen.getByRole("combobox", { name: "Background" }).textContent).toBe("Desert base");
    expect(useViewStore.getState().background).toEqual(DEFAULT_BACKGROUND);

    pickOption("Background", "Black");

    expect(read()).toEqual(DEFAULT_BACKGROUND);
  });

  it("should have the field of the color beside it while it is one, which is solid whatever is typed", () => {
    mount();

    expect(screen.queryByRole("textbox")).toBeNull();

    pickOption("Background", "Color");

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Background color of new projects" });

    expect(field.value).toBe("0x2A3550FF");

    fireEvent.change(field, { target: { value: "#3F6B4F80" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(read()).toEqual({ kind: EBackground.COLOR, color: 0x3F6B4FFF });

    // It is kept for when one is picked again.
    pickOption("Background", "White");

    expect(read()).toEqual({ kind: EBackground.WHITE, color: 0x3F6B4FFF });
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("should not ask in the picker of the color how opaque it is", async () => {
    useSettingsStore.getState().setEditor({ background: { kind: EBackground.COLOR, color: 0x3F6B4FFF } });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Pick the background color of new projects" }));

    expect(await screen.findByRole("slider", { name: "Hue" })).toBeDefined();
    expect(screen.queryByRole("slider", { name: "Alpha" })).toBeNull();
  });

  it("should ask for a picture of the user's own where the browser has none, and say that black shows until then and where it stays", async () => {
    mount();
    pickOption("Background", "Your own picture");

    expect(await screen.findByRole("button", { name: "Choose" })).toBeDefined();
    expect(screen.getByText("None")).toBeDefined();
    expect(screen.getByRole("group", { name: "Background", description: "What lies behind the TextDraws of a new project. Black shows until you pick a picture. One of your own stays in the browser it was chosen in: no file carries it." })).toBeDefined();
    expect(read()).toStrictEqual({ kind: EBackground.PICTURE, color: DEFAULT_BACKGROUND.color });
  });

  it("should say which picture that is where it has one, with the way to another", async () => {
    await writePicture(NEW_PICTURE_ID, PICTURE);
    useSettingsStore.getState().setEditor({ background: { kind: EBackground.PICTURE, color: 0xFF } });
    mount();

    expect(await screen.findByRole("button", { name: "Replace" })).toBeDefined();
    expect(screen.getByText("server.png")).toBeDefined();
    expect(screen.queryByText(/Black shows/)).toBeNull();

    pickOption("Background", "Black");
    await waitFor(() => expect(screen.queryByText("server.png")).toBeNull());
  });
});
