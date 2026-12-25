import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MODELS_UNREAD } from "../../../core/consts/game-message.const.ts";
import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { bringFolderBack, forgetGame, readGameAgain } from "../../../core/game/game.helper.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import GameSettings from "./GameSettings.tsx";



vi.mock("../../../core/game/game.helper.ts", () => ({
  pickGameFolder: vi.fn(async () => {}),
  takeGameInput: vi.fn(async () => {}),
  readGameAgain: vi.fn(async () => {}),
  forgetGame: vi.fn(async () => {}),
  bringFolderBack: vi.fn(async () => {}),
}));

describe("the game files section of the settings", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  describe("why", () => {
    it("should say that the editor ships nothing of the game's and reads the user's own copy", () => {
      render(<GameSettings />);

      expect(screen.getByText(/SATD ships nothing of the game's\..*from your own copy of GTA San Andreas/)).toBeDefined();
    });

    it("should say that nothing leaves the browser", () => {
      render(<GameSettings />);

      expect(screen.getByText(/The files are read here, in your browser.*Nothing of them is uploaded, and nothing leaves this computer\./)).toBeDefined();
    });
  });

  describe("while nothing is known of the game", () => {
    it("should ask for the folder, every way the browser has", () => {
      render(<GameSettings />);

      expect(screen.getByRole("heading", { name: "Give the editor your game folder" })).toBeDefined();
      expect(screen.getByRole("button", { name: "Choose files" })).toBeDefined();
      expect(screen.queryByRole("heading", { name: "What was found" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    });

    it("should say how far a reading is, and turn the ways off meanwhile", () => {
      render(<GameSettings />);
      act(() => useGameStore.getState().advance({ done: 2, total: 5, path: "models/hud.txd" }));

      expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Reading models/hud.txd");
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "Choose files" }).disabled).toBe(true);
    });

    it("should say why a reading gave nothing", () => {
      render(<GameSettings />);
      act(() => useGameStore.getState().fail("Nothing the editor reads was found there."));

      expect(screen.getByRole("alert").textContent).toBe("Nothing the editor reads was found there.");
    });
  });

  describe("once files are known", () => {
    it("should list what was found of each thing the editor reads", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);

      expect(screen.getByRole("heading", { name: "What was found" })).toBeDefined();
      expect(screen.getAllByRole("listitem").map(row => row.dataset.state)).toEqual(["found", "found", "partial", "missing", "missing", "missing"]);
      expect(screen.queryByRole("heading", { name: "Give the editor your game folder" })).toBeNull();
    });

    it("should say where the files came from, how old they are, how many they are and that the browser keeps them", () => {
      vi.useFakeTimers({ now: 1000 + 3 * 60 * 60 * 1000 });
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);

      expect(document.querySelector("[data-slot=game-summary]")?.textContent).toBe("Read from GTA San Andreas 3 hours ago. 4 files, 9 KB, kept in this browser.");
    });

    it("should name no folder for files that were handed over on their own", () => {
      vi.useFakeTimers({ now: 1000 });
      useGameStore.getState().take({ ...TEST_REPORT, root: null });
      render(<GameSettings />);

      expect(document.querySelector("[data-slot=game-summary]")?.textContent).toBe("Read just now. 4 files, 9 KB, kept in this browser.");
    });

    it("should say that the browser does not keep the files, and why, when it does not", () => {
      useGameStore.getState().take({ ...TEST_REPORT, unkept: "The storage of this browser is full." });
      render(<GameSettings />);

      expect(document.querySelector("[data-slot=game-summary]")?.textContent).toMatch(/known until this window is closed\.$/);
      expect(screen.getByRole("alert").textContent).toBe("This browser does not keep the files. The storage of this browser is full.");
    });

    it("should say that the archives of models are out of reach, and bring them back from its button", () => {
      useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.AWAY });
      render(<GameSettings />);

      expect(document.querySelector("[data-slot=archives-away]")?.textContent).toMatch(/^The archives of models are out of reach\./);
      fireEvent.click(screen.getByRole("button", { name: "Bring the folder back" }));
      expect(bringFolderBack).toHaveBeenCalledOnce();
    });

    it("should say that a folder that was read before the editor showed models is to be read again", () => {
      useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.UNREAD });
      render(<GameSettings />);

      expect(document.querySelector("[data-slot=archives-away]")?.textContent).toBe(MODELS_UNREAD);
      expect(screen.queryByRole("button", { name: "Bring the folder back" })).toBeNull();
    });

    it("should say nothing of the archives while they are at hand, or were never there", () => {
      useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.AT_HAND });
      render(<GameSettings />);
      act(() => useGameStore.getState().take(TEST_REPORT));

      expect(document.querySelector("[data-slot=archives-away]")).toBeNull();
    });

    it("should read the folder again from its button", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);
      fireEvent.click(screen.getByRole("button", { name: "Read again" }));

      expect(readGameAgain).toHaveBeenCalledOnce();
    });

    it("should ask for the folder to read it again once it is asked for, and say why it is when that is known", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);
      act(() => {
        useGameStore.getState().ask(EGameReading.REFRESH);
        useGameStore.getState().fail("The folder could not be read again. It is gone.");
      });

      expect(screen.getAllByRole("alert").map(alert => alert.textContent)).toEqual(["The folder could not be read again. It is gone."]);
      expect(screen.getByRole("heading", { name: "Read the folder again" })).toBeDefined();
      expect(screen.getByText(/Each file is held against the one that is kept\./)).toBeDefined();
    });

    it("should bring the asking into view, which starts with why the folder is asked for", () => {
      const seen: Array<string | null> = [];
      const spy = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
        seen.push(this.textContent);
      });

      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);
      expect(seen).toEqual([]);

      act(() => {
        useGameStore.getState().ask(EGameReading.REFRESH);
        useGameStore.getState().fail("The folder was not found where it was.");
      });

      expect(seen).toEqual([expect.stringMatching(/^Read the folder againThe folder was not found where it was\./)]);
      spy.mockRestore();
    });

    it("should ask for another folder from its button, and say that it takes the place of everything", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);
      fireEvent.click(screen.getByRole("button", { name: "Use another folder" }));

      expect(useGameStore.getState().asking).toBe(EGameReading.REPLACE);
      expect(screen.getByRole("heading", { name: "Use another folder" })).toBeDefined();
      expect(screen.getByText("The files of the folder you give take the place of everything that is kept.")).toBeDefined();
      expect(screen.getByRole("heading", { name: "What was found" })).toBeDefined();
    });

    it("should give the asking up as the section closes, so that a folder dropped later replaces nothing", () => {
      useGameStore.getState().take(TEST_REPORT);

      const { unmount } = render(<GameSettings />);

      fireEvent.click(screen.getByRole("button", { name: "Use another folder" }));
      unmount();

      expect(useGameStore.getState().asking).toBeNull();
    });

    it("should say why a folder that was dropped on the window gave nothing", () => {
      useGameStore.getState().take(TEST_REPORT);
      useGameStore.getState().fail("Nothing the editor reads was found there.");
      render(<GameSettings />);

      expect(screen.getAllByRole("alert").map(alert => alert.textContent)).toEqual(["Nothing the editor reads was found there."]);
    });

    it("should give the asking up from Cancel", () => {
      useGameStore.getState().take(TEST_REPORT);
      useGameStore.getState().ask(EGameReading.REPLACE);
      render(<GameSettings />);
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(useGameStore.getState().asking).toBeNull();
      expect(screen.queryByRole("button", { name: "Choose files" })).toBeNull();
    });

    it("should forget the files from its button", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);
      fireEvent.click(screen.getByRole("button", { name: "Forget the files" }));

      expect(forgetGame).toHaveBeenCalledOnce();
    });

    it("should say the files in use and what to do with them before the list of what was found, so that neither is past it", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);

      expect(screen.getAllByRole("heading").map(heading => heading.textContent)).toEqual(["Your own copy of the game", "The files in use", "What this browser keeps", "What was found"]);
    });

    it("should ask for a folder right under the files in use, before the list of what was found", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);
      fireEvent.click(screen.getByRole("button", { name: "Use another folder" }));

      expect(screen.getAllByRole("heading").map(heading => heading.textContent)).toEqual(["Your own copy of the game", "The files in use", "Use another folder", "What this browser keeps", "What was found"]);
    });

    it("should say how far a reading is with the files in use, and turn its buttons off meanwhile", () => {
      useGameStore.getState().take(TEST_REPORT);
      render(<GameSettings />);
      act(() => useGameStore.getState().advance({ done: 1, total: 4, path: "models/fonts.txd" }));

      expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Reading models/fonts.txd");

      for (const name of ["Read again", "Use another folder", "Forget the files"]) {
        expect(screen.getByRole<HTMLButtonElement>("button", { name }).disabled).toBe(true);
      }
    });
  });
});
