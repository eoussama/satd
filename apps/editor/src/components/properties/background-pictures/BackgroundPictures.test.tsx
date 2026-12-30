import type { JSX } from "react";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { writePicture } from "../../../core/storage/pictures.helper.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { TEST_SCENES } from "../../../test/scenes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import BackgroundPictures from "./BackgroundPictures.tsx";



const { pickFile } = vi.hoisted(() => ({ pickFile: vi.fn(async () => null) }));

vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof import("../../../core/consts/scene.const.ts")>(),
  SCENES: (await import("../../../test/scenes.ts")).TEST_SCENES,
}));

vi.mock("../../../core/file/file.helper.ts", async original => ({
  ...await original<typeof import("../../../core/file/file.helper.ts")>(),
  pickFile,
}));

/**
 * @description
 * The pictures, with what the tooltips need around them
 *
 * @returns The rendered pictures
 */
function Pictures(): JSX.Element {
  return <TooltipProvider><BackgroundPictures /></TooltipProvider>;
}

/**
 * @description
 * List the pictures that are marked as the one that shows
 *
 * @returns What each is called
 */
function listPressed(): ReadonlyArray<string | null> {
  return screen.getAllByRole("button").filter(button => button.getAttribute("aria-pressed") === "true").map(button => button.getAttribute("aria-label"));
}

describe("the pictures to lay a project over", () => {
  beforeEach(() => {
    pickFile.mockClear();
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => new Blob(["picture"]) })));
    vi.stubGlobal("createImageBitmap", async () => ({ width: 1920, height: 1080 }));
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0xFF });
  });

  afterEach(() => {
    cleanup();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should each be a button with a name, with the small picture alone loaded", () => {
    render(<Pictures />);

    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-label"))).toEqual([...TEST_SCENES.map(scene => scene.title), "Your own picture"]);
    expect(Array.from(document.querySelectorAll("img"), image => image.getAttribute("src"))).toEqual(TEST_SCENES.map(scene => `./backgrounds/small/${scene.name}.webp`));
    expect(fetch).not.toHaveBeenCalled();
    // The project has none yet, so none is marked as the one that shows.
    expect(listPressed()).toEqual([]);
  });

  it("should say of one that was picked that it is on its way until it is there, or another was picked", async () => {
    const arrive: Array<() => void> = [];

    vi.mocked(fetch).mockImplementation(async () => new Promise((resolve) => {
      arrive.push(() => resolve({ ok: true, blob: async () => new Blob(["picture"]) } as Response));
    }));
    render(<Pictures />);

    const listComing = (): ReadonlyArray<string | null> => screen.getAllByRole("button", { busy: true }).map(button => button.getAttribute("aria-label"));

    fireEvent.click(screen.getByRole("button", { name: "Desert" }));
    expect(listComing()).toEqual(["Desert"]);

    fireEvent.click(screen.getByRole("button", { name: "Desert base" }));
    expect(listComing()).toEqual(["Desert base"]);

    arrive.forEach(settle => settle());
    await waitFor(() => expect(screen.queryAllByRole("button", { busy: true })).toEqual([]));
    expect(listPressed()).toEqual(["Desert base"]);
  });

  it("should lay the project over the one that is picked, once it is there, and keep its name with the background", async () => {
    render(<Pictures />);
    fireEvent.click(screen.getByRole("button", { name: "Desert base" }));

    await waitFor(() => expect(listPressed()).toEqual(["Desert base"]));
    expect(useViewStore.getState().background).toEqual({ kind: EBackground.PICTURE, color: 0xFF, scene: "base" });
    expect(usePictureStore.getState().picture).toMatchObject({ name: "Desert base", isCover: true });
  });

  it("should ask for a picture of the user's own in the very click, which is when Safari opens the dialog for it, where the browser keeps none", () => {
    render(<Pictures />);
    fireEvent.click(screen.getByRole("button", { name: "Your own picture" }));

    expect(pickFile).toHaveBeenCalledOnce();
  });

  it("should show the user's own picture again after one of San Andreas, where the browser keeps it", async () => {
    await writePicture("one", { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80]) });
    useProjectStore.setState({ id: "one" });
    render(<Pictures />);
    fireEvent.click(screen.getByRole("button", { name: "Desert" }));
    await waitFor(() => expect(listPressed()).toEqual(["Desert"]));

    fireEvent.click(screen.getByRole("button", { name: "Your own picture" }));

    await waitFor(() => expect(usePictureStore.getState().picture?.name).toBe("server.png"));
    expect(listPressed()).toEqual(["Your own picture"]);
    expect(pickFile).not.toHaveBeenCalled();
  });
});
