import type { IAskedToast } from "../../test/toasts.ts";
import type { IGameService } from "../types/game.type.ts";

import { createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { recordToasts } from "../../test/toasts.ts";
import { HUD_LIBRARIES } from "../consts/hud.const.ts";
import { KEEP_DELAY } from "../consts/preview.const.ts";
import { keepSoon } from "./keep.helper.ts";



vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

const keep = vi.fn<IGameService["keep"]>(async () => null);

let toasts: Array<IAskedToast>;
let stop: () => void;

describe("keeping what a document uses of the game", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    keep.mockClear();
    keep.mockResolvedValue(null);
    TEST_SERVICE.current = { keep } as unknown as IGameService;
    ({ toasts, stop } = recordToasts());
    useGameStore.getState().take(TEST_REPORT);
    useDocumentStore.getState().change("Fill", document => ({
      ...document,
      textdraws: [
        createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, preview: { model: 411 } }),
        createTextDraw({ id: "b", name: "B", font: EFont.PREVIEW, preview: { model: 411 } }),
        createTextDraw({ id: "c", name: "C", font: EFont.PREVIEW, preview: { model: -2000 } }),
        createTextDraw({ id: "d", name: "D", font: EFont.SPRITE, text: "colt45:colt45icon" }),
        createTextDraw({ id: "e", name: "E", font: EFont.MENU, text: "12:30", preview: { model: 7 } }),
      ],
    }));
  });

  afterEach(async () => {
    await vi.runAllTimersAsync();
    stop();
    vi.useRealTimers();
  });

  it("should have each model and each library of the document kept once, the hidden ones too", async () => {
    useDocumentStore.getState().setHidden(["a", "b"], true);
    keepSoon();
    await vi.advanceTimersByTimeAsync(KEEP_DELAY);

    expect(keep).toHaveBeenCalledExactlyOnceWith([411, -2000], ["colt45", ...HUD_LIBRARIES]);
  });

  it("should wait until nothing new is read for a moment", async () => {
    keepSoon();
    await vi.advanceTimersByTimeAsync(KEEP_DELAY - 1);
    keepSoon();
    await vi.advanceTimersByTimeAsync(KEEP_DELAY - 1);
    expect(keep).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(keep).toHaveBeenCalledOnce();
  });

  it("should say once that the browser could not keep it, and why", async () => {
    keep.mockResolvedValue("The storage of this browser is full.");

    for (let time = 0; time < 2; time++) {
      keepSoon();
      await vi.advanceTimersByTimeAsync(KEEP_DELAY);
    }

    expect(toasts.map(toast => toast.description)).toEqual(["This browser could not keep the models of this project. The storage of this browser is full. They show until this window is closed, and need your game folder after that."]);
  });

  it("should keep nothing once the game was forgotten", async () => {
    keepSoon();
    useGameStore.getState().take(null);
    await vi.advanceTimersByTimeAsync(KEEP_DELAY);

    expect(keep).not.toHaveBeenCalled();
  });
});
