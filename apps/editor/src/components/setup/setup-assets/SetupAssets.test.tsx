import type { IGameReport } from "../../../core/types/game.type.ts";

import { EGamePart } from "@satd/game";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { EOutlineReason } from "../../../core/enums/outline-reason.enum.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useNoticeStore } from "../../../state/notice.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import SetupAssets from "./SetupAssets.tsx";



vi.mock("../../../core/game/listing.helper.ts", async original => ({
  ...await original<typeof import("../../../core/game/listing.helper.ts")>(),
  hasFolderInput: () => true,
}));

/**
 * @description
 * What is known of a game whose folder models was given alone
 */
const DEEP: IGameReport = { ...TEST_REPORT, root: "models", parts: TEST_REPORT.parts.map(part => part.part === EGamePart.FONT_DATA ? { ...part, found: [], missing: part.found } : part) };

describe("the step of the setup for the game's files", () => {
  it("should ask for the folder, say that nothing leaves the computer, and send the notice of the stage away for good", () => {
    render(<SetupAssets />);

    expect(screen.getByText("SATD ships no file of the game. Give it your GTA San Andreas folder, the one that holds gta_sa.exe, and it reads the fonts, the sprites and the models there.")).toBeDefined();
    expect(screen.getByText("Drop the folder here")).toBeDefined();
    expect(screen.getByText("The files are read here, in your browser. Nothing leaves this computer.")).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(useNoticeStore.getState().dismissed.has(EOutlineReason.NO_GAME)).toBe(true);
  });

  it("should have a folder that is dropped take the place of what is known for as long as it asks for one", () => {
    const { unmount } = render(<SetupAssets />);

    expect(useGameStore.getState().asking).toBe(EGameReading.REPLACE);

    // What was read of it was not all there is to read: another one is asked for in its place.
    act(() => useGameStore.getState().take(DEEP));

    expect(useGameStore.getState().asking).toBe(EGameReading.REPLACE);

    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(useGameStore.getState().asking).toBeNull();

    act(() => useGameStore.getState().take(null));
    unmount();

    expect(useGameStore.getState().asking).toBeNull();
  });

  it("should say how far the reading is in the place where the folder was given", () => {
    render(<SetupAssets />);
    act(() => useGameStore.getState().begin());

    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Looking through the folder");
    expect(screen.queryByText("Drop the folder here")).toBeNull();

    act(() => useGameStore.getState().advance({ done: 14, total: 38, path: "models/txd/ld_card.txd" }));

    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Reading models/txd/ld_card.txd");
    expect(screen.getByText("14 of 38")).toBeDefined();
  });

  it("should say what was wrong with a folder, and go on asking", () => {
    render(<SetupAssets />);
    act(() => useGameStore.getState().fail("Nothing the editor reads was found there."));

    expect(screen.getByRole("alert").textContent).toBe("Nothing the editor reads was found there.");
    expect(screen.getByText("Drop the folder here")).toBeDefined();
  });

  it("should ask for another folder where the fonts were not all in the one that was given", () => {
    useGameStore.getState().take(DEEP);
    render(<SetupAssets />);

    expect(screen.getByRole("alert").textContent).toBe("The fonts were not all in that folder. Give it the one that holds gta_sa.exe.");
    expect(screen.getByRole("button", { name: "Choose folder" })).toBeDefined();
    expect(screen.queryByText("SATD draws with your game now")).toBeNull();
  });

  it("should say that the editor draws with the game once it has it, and what was read", () => {
    useGameStore.getState().take({ ...TEST_REPORT, readAt: Date.now() });
    render(<SetupAssets />);

    expect(screen.getByText("SATD draws with your game now")).toBeDefined();
    expect(screen.getByText("Read from GTA San Andreas just now. 4 files, 9 KB, kept in this browser.")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    // It is not asked for what it has.
    expect(screen.queryByText(/Give it your GTA San Andreas folder/)).toBeNull();
  });

  it("should warn where the browser does not keep the files", () => {
    useGameStore.getState().take({ ...TEST_REPORT, readAt: Date.now(), unkept: "The storage of this browser is full." });
    render(<SetupAssets />);

    expect(screen.getByText(/known until this window is closed\.$/)).toBeDefined();
    expect(screen.getByRole("alert").textContent).toBe("This browser does not keep the files. The storage of this browser is full.");
  });
});
