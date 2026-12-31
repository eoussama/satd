import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_BACKGROUND, NEW_PICTURE_ID } from "../../../core/consts/background.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { startProject } from "../../../core/project/session.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { readPicture, writePicture } from "../../../core/storage/pictures.helper.ts";
import { isUntouched } from "../../../core/tabs/show.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import BackgroundTiles from "./BackgroundTiles.tsx";



const PICTURE = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

const { given, pickFile } = vi.hoisted(() => ({ given: { scenes: [] as ReadonlyArray<unknown> }, pickFile: vi.fn(async (): Promise<File | null> => null) }));

vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof import("../../../core/consts/scene.const.ts")>(),
  get SCENES() {
    return given.scenes;
  },
}));

vi.mock("../../../core/file/file.helper.ts", async original => ({ ...await original<typeof import("../../../core/file/file.helper.ts")>(), pickFile }));

/**
 * @description
 * Render the tiles
 */
function mount(): void {
  render(<TooltipProvider><BackgroundTiles /></TooltipProvider>);
}

/**
 * @description
 * Wait for it to be known whether the browser has a picture of the user's own
 *
 * @returns A promise that settles once it is
 */
async function settle(): Promise<void> {
  await act(async () => void await readPicture(NEW_PICTURE_ID));
}

/**
 * @description
 * Find a tile
 *
 * @param name - What it is called
 * @returns The tile
 */
function tile(name: string): HTMLElement {
  return screen.getByRole("button", { name });
}

/**
 * @description
 * List the tiles that are on
 *
 * @returns What they are called
 */
function listOn(): ReadonlyArray<string | null> {
  return screen.getAllByRole("button", { pressed: true }).map(item => item.getAttribute("aria-label"));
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

describe("the backgrounds in the setup", () => {
  beforeEach(async () => {
    given.scenes = (await import("../../../test/scenes.ts")).TEST_SCENES;
    pickFile.mockClear();
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 640, height: 448 })));
    startProject();
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be all a project can lie over, called by its name, with the one new projects are over on", () => {
    mount();

    expect(screen.getAllByRole("button").map(item => item.getAttribute("aria-label"))).toEqual(["Black", "White", "Checkerboard", "Color", "Your own picture", "Desert", "Desert base"]);
    expect(Array.from(document.querySelectorAll("img"), image => image.getAttribute("src"))).toEqual(["./backgrounds/small/desert.webp", "./backgrounds/small/base.webp"]);
    expect(listOn()).toEqual(["Black"]);
  });

  it("should have no picture of San Andreas in a version of the editor without them", () => {
    given.scenes = [];
    mount();

    expect(screen.getAllByRole("button")).toHaveLength(5);
  });

  it("should lay new projects over the one that is clicked, the one behind too, which stays as new as it was", () => {
    mount();

    for (const [name, background] of [["White", { kind: "white" }], ["Checkerboard", { kind: "checkerboard" }], ["Desert", { kind: "picture", scene: "desert" }], ["Black", { kind: "black" }]] as const) {
      fireEvent.click(tile(name));
      // Another click on it changes nothing.
      fireEvent.click(tile(name));

      expect(read()).toStrictEqual({ color: DEFAULT_BACKGROUND.color, ...background });
      expect(useViewStore.getState().background).toStrictEqual({ color: DEFAULT_BACKGROUND.color, ...background });
      expect(listOn()).toEqual([name]);
    }

    expect(isUntouched()).toBe(true);
    expect(pickFile).not.toHaveBeenCalled();
  });

  it("should lay them over a color and open its picker, which gives a solid one at once", async () => {
    mount();
    fireEvent.click(tile("Color"));

    expect(read()).toEqual({ kind: EBackground.COLOR, color: DEFAULT_BACKGROUND.color });
    expect(await screen.findByRole("dialog", { name: "Background color" })).toBeDefined();

    fireEvent.keyDown(screen.getByRole("slider", { name: "Alpha" }), { key: "ArrowLeft" });
    expect(read()).toEqual({ kind: EBackground.COLOR, color: DEFAULT_BACKGROUND.color });

    fireEvent.click(screen.getAllByRole("button", { name: /0x[0-9A-F]{8}$/ }).at(-1)!);

    expect(read()).not.toEqual({ kind: EBackground.COLOR, color: DEFAULT_BACKGROUND.color });
    expect(useViewStore.getState().background).toEqual(read());
    expect(isUntouched()).toBe(true);
  });

  it("should show the color on its tile, with an icon that stands out from it", () => {
    useSettingsStore.getState().setEditor({ background: { kind: EBackground.COLOR, color: 0xF5F5F5FF } });
    mount();

    const fill = tile("Color").querySelector<HTMLElement>("span");

    expect(fill?.style.backgroundColor).not.toBe("");
    expect(fill?.className).toContain("text-black");
  });

  it("should ask for a picture of the user's own in the click itself where there is none, and stay where it was when none is picked", async () => {
    mount();
    await settle();
    fireEvent.click(tile("Your own picture"));

    expect(pickFile).toHaveBeenCalledExactlyOnceWith("image/*");
    expect(tile("Your own picture").querySelector("svg")).not.toBeNull();
    await waitFor(() => expect(listOn()).toEqual(["Black"]));
    expect(read()).toEqual(DEFAULT_BACKGROUND);
  });

  it("should show the one there is, lay new projects over it at a click, and ask for another once it is on", async () => {
    await writePicture(NEW_PICTURE_ID, PICTURE);
    mount();
    await waitFor(() => expect(tile("Your own picture").querySelector("img")).not.toBeNull());
    fireEvent.click(tile("Your own picture"));

    expect(pickFile).not.toHaveBeenCalled();
    expect(read()).toStrictEqual({ kind: EBackground.PICTURE, color: DEFAULT_BACKGROUND.color });
    expect(listOn()).toEqual(["Your own picture"]);

    pickFile.mockResolvedValueOnce(new File([PICTURE.bytes], "other.png", { type: "image/png" }));
    fireEvent.click(tile("Your own picture"));

    expect(pickFile).toHaveBeenCalledOnce();
    await waitFor(() => expect(useViewStore.getState().background.kind).toBe(EBackground.PICTURE));
    expect(listOn()).toEqual(["Your own picture"]);
  });

  it("should have black on where the settings say a picture of the user's own and the browser has none", async () => {
    useSettingsStore.getState().setEditor({ background: { kind: EBackground.PICTURE, color: 0xFF } });
    mount();

    await waitFor(() => expect(listOn()).toEqual(["Black"]));

    fireEvent.click(tile("Your own picture"));

    expect(pickFile).toHaveBeenCalledOnce();
  });
});
