import type { IGameProblem } from "@satd/game";

import type { IAskedToast } from "../../test/toasts.ts";

import { EGameProblemCode } from "@satd/game";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { recordToasts } from "../../test/toasts.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { toastManager } from "../toast/toast.helper.ts";
import { announceUnreadable, hasUnreadable, noteUnreadable, withdrawUnreadable } from "./unreadable.helper.ts";



const HUD: IGameProblem = { code: EGameProblemCode.UNREADABLE_FILE, path: "models/hud.txd", message: "models/hud.txd could not be read. This browser no longer keeps it." };
const LIBRARY: IGameProblem = { code: EGameProblemCode.UNREADABLE_FILE, path: "models/txd/ld_test.txd", message: "models/txd/ld_test.txd could not be read. This browser no longer keeps it." };
const MISSING: IGameProblem = { code: EGameProblemCode.MISSING_FILE, path: "models/txd/ld_none.txd", message: "models/txd/ld_none.txd was not found." };
const UNKNOWN: IGameProblem = { code: EGameProblemCode.MISSING_TEXTURE, path: "models/hud.txd", message: "models/hud.txd has no texture named nothing." };

let toasts: Array<IAskedToast>;
let stop: () => void;

describe("files of the game that can no longer be read", () => {
  beforeEach(() => {
    useGameStore.getState().take(TEST_REPORT);
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => stop());

  describe("as something first needs them", () => {
    it("should be listed with what was found of the game, and said with the way to hand the files over again", () => {
      noteUnreadable([HUD]);

      expect(useGameStore.getState().game?.problems).toEqual([HUD]);
      expect(toasts).toHaveLength(1);
      expect(toasts[0]).toMatchObject({ type: "error", description: "models/hud.txd could not be read. This browser no longer keeps it. Read your game folder again to have it back." });

      toasts[0]?.actionProps?.onClick();

      expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME });
    });

    it("should be said once, however many are found out one after the other, and all be listed", () => {
      noteUnreadable([HUD]);
      noteUnreadable([LIBRARY]);
      noteUnreadable([HUD, LIBRARY]);

      expect(useGameStore.getState().game?.problems).toEqual([HUD, LIBRARY]);
      expect(toasts).toHaveLength(1);
    });

    it("should be said together when several are found out at once", () => {
      noteUnreadable([HUD, LIBRARY]);

      expect(toasts.map(toast => toast.description)).toEqual(["Some files of the game could not be read. Read your game folder again to have them back."]);
    });

    it("should be said anew once the game was read again and lost another", () => {
      noteUnreadable([HUD]);
      useGameStore.getState().take({ ...TEST_REPORT });
      noteUnreadable([LIBRARY]);

      expect(toasts).toHaveLength(2);
    });

    it("should not be made of a file or a texture the game never had", () => {
      noteUnreadable([MISSING, UNKNOWN]);

      expect(useGameStore.getState().game).toBe(TEST_REPORT);
      expect(toasts).toEqual([]);
    });

    it("should be nothing to tell while nothing is known of the game", () => {
      useGameStore.getState().take(null);
      noteUnreadable([HUD]);

      expect(useGameStore.getState().game).toBeNull();
      expect(toasts).toEqual([]);
    });
  });

  describe("once the game was read again", () => {
    it("should no longer be said, since what the toast asks for was done", () => {
      const close = vi.spyOn(toastManager, "close");

      noteUnreadable([HUD]);
      withdrawUnreadable();
      withdrawUnreadable();

      expect(close).toHaveBeenCalledOnce();
      expect(close).toHaveBeenCalledWith(toasts[0]?.id);

      close.mockRestore();
    });
  });

  describe("on a later visit", () => {
    it("should be said when the browser kept them and no longer has them whole", () => {
      announceUnreadable({ ...TEST_REPORT, problems: [{ ...HUD, path: "Models/HUD.TXD" }] });

      expect(toasts.map(toast => toast.description)).toEqual(["models/hud.txd could not be read. This browser no longer keeps it. Read your game folder again to have it back."]);
    });

    it("should not be made of a file the user's disk did not give as the folder was read", () => {
      announceUnreadable({ ...TEST_REPORT, problems: [{ ...HUD, path: "models/particle.txd" }, UNKNOWN] });

      expect(toasts).toEqual([]);
    });
  });

  it("should be told from a game that has them all", () => {
    expect(hasUnreadable(null)).toBe(false);
    expect(hasUnreadable({ ...TEST_REPORT, problems: [MISSING, UNKNOWN] })).toBe(false);
    expect(hasUnreadable({ ...TEST_REPORT, problems: [MISSING, HUD] })).toBe(true);
  });
});
