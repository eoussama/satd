import type { IBackdropPicture } from "../../../core/types/background.type.ts";
import type { IShot, IShotInit } from "../../../core/types/shot.type.ts";

import { EHudPart } from "@satd/hud";
import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EBackground } from "../../../core/enums/background.enum.ts";
import { showHudPart } from "../../../core/hud/parts.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { pickOption } from "../../../test/select.ts";
import PictureExport from "./PictureExport.tsx";



let asked: Array<IShotInit>;
let answer: (init: IShotInit) => Promise<IShot>;

vi.mock("../../../core/shot/shot.helper.ts", async original => ({
  ...await original<typeof import("../../../core/shot/shot.helper.ts")>(),
  takeShot: async (init: IShotInit) => {
    asked.push(init);

    return answer(init);
  },
}));

/**
 * @description
 * Render what the dialog holds, and wait for the first picture, or for what is said in its place
 *
 * @returns A promise that settles once it shows
 */
async function mount(): Promise<void> {
  render(<PictureExport />);
  await act(async () => {});
}

describe("the export as a picture", () => {
  beforeEach(() => {
    asked = [];
    answer = async () => ({ file: new Blob(["x".repeat(2048)], { type: "image/png" }), size: { width: 1920, height: 1080 }, notes: [] });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:shot");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should show the picture, and say what file it is and how large", async () => {
    await mount();

    expect(screen.getByRole<HTMLImageElement>("img", { name: "The picture as it is exported" }).src).toBe("blob:shot");
    expect(screen.getByText("Untitled.png, 1920 × 1080, 2 KB")).toBeDefined();
    expect(asked).toEqual([{ scale: null, background: true, hud: false, around: null }]);
  });

  it("should offer nothing to take while the picture is painted", () => {
    answer = async () => new Promise(() => {});
    render(<PictureExport />);

    expect(screen.getByRole("status").textContent).toBe("Painting");
    expect(screen.getByRole("button", { name: "Download" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("button", { name: "Copy" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("should be painted again at another size and without a background, which are kept with the project", async () => {
    await mount();
    pickOption("Size", "1280 × 896");
    await act(async () => {});
    await act(async () => void fireEvent.click(screen.getByRole("switch", { name: "Background" })));

    expect(asked.slice(1)).toEqual([{ scale: 2, background: true, hud: false, around: null }, { scale: 2, background: false, hud: false, around: null }]);
    expect(useExportStore.getState().settings.picture).toEqual({ scale: 2, background: false, hud: false });
    expect(screen.getByText(/^2 times the canvas/)).toBeDefined();
    expect(screen.getByText(/see-through there/)).toBeDefined();

    pickOption("Size", "1920 × 1080");
    await act(async () => {});

    expect(useExportStore.getState().settings.picture.scale).toBeNull();
  });

  it("should say what lies behind the TextDraws, which is black for a project that has no picture yet", async () => {
    act(() => useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x000000FF }));
    await mount();

    expect(screen.getByText(/^Black lies behind/)).toBeDefined();

    act(() => usePictureStore.getState().show({} as IBackdropPicture));

    expect(screen.getByText(/^Your picture lies behind/)).toBeDefined();
  });

  it("should offer the target screen of the project first, whatever it is", async () => {
    act(() => useViewStore.getState().setScreen({ width: 1366, height: 768 }));
    await mount();
    fireEvent.click(screen.getByRole("combobox", { name: "Size" }));

    expect(screen.getAllByRole("option").map(option => option.textContent).slice(0, 3)).toEqual(["1366 × 768", "640 × 448", "1280 × 896"]);
  });

  it("should be of what is selected when that is asked for, and offer it only with something selected", async () => {
    await mount();

    expect(screen.queryByRole("group", { name: "Area" })).toBeNull();

    act(() => {
      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "A" })] }));
      useDocumentStore.getState().select(["a"]);
    });
    await act(async () => void fireEvent.click(within(screen.getByRole("group", { name: "Area" })).getByRole("button", { name: "Selection" })));

    expect(asked.at(-1)).toEqual({ scale: null, background: true, hud: false, around: ["a"] });
  });

  it("should have what shows of the HUD when that is asked for, and offer it only while something of it shows", async () => {
    await mount();

    expect(screen.queryByRole("switch", { name: "HUD" })).toBeNull();

    await act(async () => showHudPart(EHudPart.MONEY, true));

    expect(screen.getByRole("switch", { name: "HUD" }).getAttribute("aria-checked")).toBe("false");
    expect(asked.at(-1)).toMatchObject({ hud: false });

    await act(async () => void fireEvent.click(screen.getByRole("switch", { name: "HUD" })));

    expect(asked.at(-1)).toMatchObject({ hud: true });

    await act(async () => showHudPart(EHudPart.MONEY, false));

    expect(asked.at(-1)).toMatchObject({ hud: false });
    expect(useExportStore.getState().settings.picture.hud).toBe(true);
  });

  it("should say what a player would see otherwise", async () => {
    answer = async () => ({ file: new Blob(["x"]), size: { width: 1, height: 1 }, notes: ["models/hud.txd is not in the game folder."] });
    await mount();

    expect(within(screen.getByRole("region", { name: "Left out, or not exact" })).getByRole("listitem").textContent).toBe("models/hud.txd is not in the game folder.");
  });

  it("should say why there is no picture, with nothing to take", async () => {
    answer = async () => Promise.reject(new Error("Nothing of what is selected is on the screen."));
    await mount();

    expect(screen.getByRole("alert").textContent).toBe("Nothing of what is selected is on the screen.");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("should download the picture under the name of the project, and copy it", async () => {
    const names: Array<string> = [];
    const write = vi.fn(async () => {});

    vi.stubGlobal("ClipboardItem", class {});
    vi.stubGlobal("navigator", { platform: navigator.platform, clipboard: { write } });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(names).toEqual(["Untitled.png"]);
    await vi.waitFor(() => expect(write).toHaveBeenCalledOnce());
    vi.unstubAllGlobals();
  });
});
