import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { EGameProblemCode } from "@satd/game";
import { describe, expect, it, vi } from "vitest";

import { EGameReading } from "../core/enums/game-reading.enum.ts";
import { TEST_FONT_DATA } from "../test/fonts.ts";
import { TEST_REPORT } from "../test/report.ts";
import { useGameStore } from "./game.state.ts";



describe("the game store", () => {
  it("should start knowing nothing of the game, with the widths that stand in for the game's", () => {
    const { data, game, reading, failure, asking, hasFolder, revision } = useGameStore.getState();

    expect(data).toBe(APPROXIMATE_FONT_DATA);
    expect({ game, reading, failure, asking, hasFolder, revision }).toEqual({ game: null, reading: null, failure: null, asking: null, hasFolder: false, revision: 0 });
  });

  describe("a reading", () => {
    it("should be under way once it begins, with nothing read yet", () => {
      useGameStore.getState().fail("Nothing was found.");
      useGameStore.getState().begin();

      expect(useGameStore.getState().reading).toEqual({ done: 0, total: 0, path: null });
      expect(useGameStore.getState().failure).toBeNull();
    });

    it("should be as far as it was last said to be", () => {
      useGameStore.getState().begin();
      useGameStore.getState().advance({ done: 3, total: 27, path: "models/hud.txd" });

      expect(useGameStore.getState().reading).toEqual({ done: 3, total: 27, path: "models/hud.txd" });
    });

    it("should end when what is known of the game is taken, with its widths in force", () => {
      useGameStore.getState().ask(EGameReading.REPLACE);
      useGameStore.getState().begin();
      useGameStore.getState().take(TEST_REPORT);

      expect(useGameStore.getState().game).toBe(TEST_REPORT);
      expect(useGameStore.getState().data).toBe(TEST_FONT_DATA);
      expect(useGameStore.getState().reading).toBeNull();
      expect(useGameStore.getState().asking).toBeNull();
    });

    it("should end when it gave nothing, and leave what was known as it was", () => {
      useGameStore.getState().take(TEST_REPORT);
      useGameStore.getState().begin();
      useGameStore.getState().fail("Nothing was found.");

      expect(useGameStore.getState().reading).toBeNull();
      expect(useGameStore.getState().failure).toBe("Nothing was found.");
      expect(useGameStore.getState().game).toBe(TEST_REPORT);
      expect(useGameStore.getState().data).toBe(TEST_FONT_DATA);
    });
  });

  describe("the widths in force", () => {
    it("should be the ones that stand in for the game's when the game gives none", () => {
      useGameStore.getState().take({ ...TEST_REPORT, data: null });

      expect(useGameStore.getState().data).toBe(APPROXIMATE_FONT_DATA);
    });

    it("should stay the very same when the game is read again and gives the same widths", () => {
      useGameStore.getState().take(TEST_REPORT);
      useGameStore.getState().take({ ...TEST_REPORT, data: structuredClone(TEST_FONT_DATA) });

      expect(useGameStore.getState().data).toBe(TEST_FONT_DATA);
    });

    it("should be others once the game gives others", () => {
      const other = { tables: [TEST_FONT_DATA.tables[0], { ...TEST_FONT_DATA.tables[1], unproportional: 21 }] } as const;

      useGameStore.getState().take(TEST_REPORT);
      useGameStore.getState().take({ ...TEST_REPORT, data: other });

      expect(useGameStore.getState().data).toBe(other);
    });

    it("should be the ones that stand in again once the game is forgotten", () => {
      useGameStore.getState().take(TEST_REPORT);
      useGameStore.getState().take(null);

      expect(useGameStore.getState().game).toBeNull();
      expect(useGameStore.getState().data).toBe(APPROXIMATE_FONT_DATA);
    });
  });

  describe("what turns out to be wrong with a file later", () => {
    const problem = { code: EGameProblemCode.UNREADABLE_FILE, path: "models/hud.txd", message: "models/hud.txd could not be read." } as const;

    it("should be known beside what was wrong already, with nothing else of the game changed", () => {
      const known = { ...problem, code: EGameProblemCode.INVALID_DICTIONARY, path: "models/txd/LD_TEST.txd" } as const;

      useGameStore.getState().take({ ...TEST_REPORT, problems: [known] });
      useGameStore.getState().complain([problem]);

      expect(useGameStore.getState().game).toEqual({ ...TEST_REPORT, problems: [known, problem] });
      expect(useGameStore.getState().revision).toBe(1);
    });

    it("should be nothing while nothing is known of the game", () => {
      useGameStore.getState().complain([problem]);

      expect(useGameStore.getState().game).toBeNull();
    });
  });

  describe("the revision", () => {
    it("should go up each time what is known of the game is taken, and each time textures arrive", () => {
      useGameStore.getState().take(TEST_REPORT);
      useGameStore.getState().bump();
      useGameStore.getState().take(null);

      expect(useGameStore.getState().revision).toBe(3);
    });
  });

  describe("what the user is asked", () => {
    it("should be what the folder is read for, until it is read or the asking is given up", () => {
      useGameStore.getState().ask(EGameReading.REFRESH);

      expect(useGameStore.getState().asking).toBe(EGameReading.REFRESH);

      useGameStore.getState().ask(null);

      expect(useGameStore.getState().asking).toBeNull();
    });

    it("should let go of why the last reading gave nothing", () => {
      useGameStore.getState().fail("Nothing was found.");
      useGameStore.getState().ask(EGameReading.REPLACE);

      expect(useGameStore.getState().failure).toBeNull();
    });

    it("should tell its listeners nothing while it stays the same", () => {
      const listener = vi.fn();
      const unsubscribe = useGameStore.subscribe(listener);

      useGameStore.getState().ask(null);
      useGameStore.getState().keepFolder(false);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("the folder", () => {
    it("should be kept or not as it is said to be", () => {
      useGameStore.getState().keepFolder(true);

      expect(useGameStore.getState().hasFolder).toBe(true);

      useGameStore.getState().keepFolder(false);

      expect(useGameStore.getState().hasFolder).toBe(false);
    });
  });

  it("should take how much is kept of the game once files were let go of, and stay without a game that has none", () => {
    useGameStore.getState().recount({ files: 1, bytes: 2 });
    expect(useGameStore.getState().game).toBeNull();

    useGameStore.getState().take(TEST_REPORT);
    useGameStore.getState().recount({ files: 1, bytes: 2 });

    expect(useGameStore.getState().game).toEqual({ ...TEST_REPORT, files: 1, bytes: 2 });
  });
});
