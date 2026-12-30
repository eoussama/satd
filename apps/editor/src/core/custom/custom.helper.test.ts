import type { IAskedToast } from "../../test/toasts.ts";
import type { ICustomEntry, ICustomStatus } from "../types/custom.type.ts";
import type { IGameService } from "../types/game.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { createCustom } from "../../test/custom.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { recordToasts } from "../../test/toasts.ts";
import { findWork, takeWork } from "../tabs/work.helper.ts";
import { addCustom, askForCustomFiles, openCustoms, removeCustom, settleCustoms } from "./custom.helper.ts";



const retried = vi.hoisted(() => vi.fn<(models: ReadonlyArray<number>) => void>());

vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));
vi.mock("../preview/previews.helper.ts", async load => ({ ...await load<typeof import("../preview/previews.helper.ts")>(), retryPreviews: retried }));

const SHAPE = new File(["x"], "chair.dff");
const TEXTURES = new File(["y"], "chair.txd");
const CHAIR = createCustom(-2000);
const missing = new Set<number>();
const customs = vi.fn(async (entries: ReadonlyArray<ICustomEntry>): Promise<ReadonlyArray<ICustomStatus>> => entries.map(({ model }) => ({ model, isMissing: missing.has(model), problem: null })));
const takeCustom = vi.fn<IGameService["takeCustom"]>();

let toasts: Array<IAskedToast>;
let stop: () => void;

/**
 * @description
 * List the custom models of the project
 *
 * @returns Their numbers
 */
function models(): Array<number> {
  return useCustomStore.getState().customs.map(custom => custom.model);
}

describe("the custom models of a project", () => {
  beforeEach(async () => {
    missing.clear();
    TEST_SERVICE.current = { customs, takeCustom } as unknown as IGameService;
    ({ toasts, stop } = recordToasts());
    useGameStore.getState().take(TEST_REPORT);

    // Each test starts from a worker that has none.
    useCustomStore.getState().open([]);
    await settleCustoms();
    customs.mockClear();
    takeCustom.mockReset();
  });

  afterEach(() => {
    stop();
  });

  describe("as the project is opened", () => {
    it("should be handed to the worker, and be known to stand well", async () => {
      await openCustoms([CHAIR]);

      expect(customs).toHaveBeenCalledExactlyOnceWith([CHAIR]);
      expect(useCustomStore.getState().statuses.get(-2000)).toEqual({ model: -2000, isMissing: false, problem: null });
      expect(toasts).toEqual([]);
    });

    it("should be said to be missing when this browser does not have their files, with the way to give them", async () => {
      missing.add(-2000).add(20001);
      await openCustoms([CHAIR, createCustom(20001, 7), createCustom(-2001)]);

      expect(toasts.map(toast => toast.description)).toEqual(["The files of the custom models model-2000 (-2000) and model20001 (20001) are not in this browser. Placeholders stand in for them until you give them."]);

      toasts[0]?.actionProps?.onClick();
      expect(toasts[0]?.actionProps?.children).toBe("Give their files");
      expect(useDialogStore.getState()).toMatchObject({ customs: true, giving: -2000 });
    });

    it("should ask nothing of the worker for a project without any, but once those of the project before are to go", async () => {
      await openCustoms([]);
      expect(customs).not.toHaveBeenCalled();

      await openCustoms([CHAIR]);
      await openCustoms([]);
      expect(customs).toHaveBeenLastCalledWith([]);
    });

    it("should have what shows them made anew", async () => {
      const { revision } = useGameStore.getState();

      await openCustoms([CHAIR]);

      expect(useGameStore.getState().revision).toBe(revision + 1);
    });

    it("should be left as they are known when the worker does not answer", async () => {
      customs.mockRejectedValueOnce(new Error("The worker stopped."));
      await openCustoms([CHAIR]);

      expect(models()).toEqual([-2000]);
      expect(useCustomStore.getState().statuses.size).toBe(0);
    });
  });

  describe("taken in", () => {
    it("should be of the project once the worker took the files", async () => {
      takeCustom.mockResolvedValue({ entry: CHAIR, problems: [] });

      expect(await addCustom({ model: -2000, base: 1500 }, SHAPE, TEXTURES)).toEqual([true, []]);
      expect(takeCustom).toHaveBeenCalledWith({ model: -2000, base: 1500 }, { name: "chair.dff", file: SHAPE }, { name: "chair.txd", file: TEXTURES });
      expect(models()).toEqual([-2000]);
      expect(useCustomStore.getState().statuses.get(-2000)?.isMissing).toBe(false);
    });

    it("should be under the names of its files as they are typed, where a Mac names them in pieces", async () => {
      const [shape, textures] = [new File([], "ta\u0301ble\u00A01.dff"), new File([], "ta\u0301ble.txd")];

      takeCustom.mockResolvedValue({ entry: CHAIR, problems: [] });
      await addCustom({ model: -2000, base: 1500 }, shape, textures);

      expect(takeCustom).toHaveBeenCalledWith({ model: -2000, base: 1500 }, { name: "t\u00E1ble 1.dff", file: shape }, { name: "t\u00E1ble.txd", file: textures });
    });

    it("should not be when the game would refuse a file, and say why", async () => {
      takeCustom.mockResolvedValue({ entry: null, problems: ["The model file is not one the game reads."] });

      expect(await addCustom({ model: -2000, base: 1500 }, SHAPE, TEXTURES)).toEqual([false, ["The model file is not one the game reads."]]);
      takeCustom.mockRejectedValue(new Error("The worker stopped."));
      expect(await addCustom({ model: -2000, base: 1500 }, SHAPE, TEXTURES)).toEqual([false, ["The files could not be read. The worker stopped."]]);
      expect(models()).toEqual([]);
    });

    it("should be of the project it was given to when another tab is gone to meanwhile, and of no other", async () => {
      const { id } = useProjectStore.getState();
      const { tabs } = useTabsStore.getState();

      takeCustom.mockImplementation(async () => {
        useTabsStore.getState().arrange([{ id, name: "Hud", work: takeWork(), isAway: false, isBehind: false, isNew: false, isPinned: false }]);
        useProjectStore.getState().open("another");

        return { entry: CHAIR, problems: [] };
      });

      expect(await addCustom({ model: -2000, base: 1500 }, SHAPE, TEXTURES)).toEqual([true, []]);
      expect(models()).toEqual([]);
      expect(findWork(id)?.customs.customs).toEqual([CHAIR]);
      expect(customs).toHaveBeenLastCalledWith([]);

      useTabsStore.getState().arrange(tabs);
    });

    it("should not be of another project that was opened meanwhile", async () => {
      takeCustom.mockImplementation(async () => {
        useProjectStore.getState().open("another");

        return { entry: CHAIR, problems: [] };
      });

      expect(await addCustom({ model: -2000, base: 1500 }, SHAPE, TEXTURES)).toEqual([false, []]);
      expect(models()).toEqual([]);
      expect(customs).toHaveBeenLastCalledWith([]);
    });
  });

  describe("taken out", () => {
    it("should be gone from the project and the worker, and come back with what the toast offers", async () => {
      await openCustoms([CHAIR]);
      removeCustom(CHAIR);

      expect(models()).toEqual([]);
      expect(customs).toHaveBeenLastCalledWith([]);
      expect(toasts.at(-1)?.description).toBe("Removed model-2000");

      toasts.at(-1)?.actionProps?.onClick();
      expect(models()).toEqual([-2000]);
      expect(customs).toHaveBeenLastCalledWith([CHAIR]);
    });

    it("should be let go of by what shows them when several go before the worker answers", async () => {
      const both = [CHAIR, createCustom(-2001)];

      await openCustoms(both);
      retried.mockClear();
      both.forEach(removeCustom);
      await vi.waitFor(() => expect(retried).toHaveBeenCalled());

      expect(retried.mock.calls.flatMap(([gone]) => gone).toSorted()).toEqual([-2000, -2001]);
    });

    it("should come back to the project it was removed from, and not to the one that is on by then", async () => {
      const { id } = useProjectStore.getState();

      await openCustoms([CHAIR]);
      removeCustom(CHAIR);
      useTabsStore.getState().change(id, { work: takeWork() });
      useProjectStore.getState().open("another");
      toasts.at(-1)?.actionProps?.onClick();

      expect(models()).toEqual([]);
      expect(findWork(id)?.customs.customs).toEqual([CHAIR]);
    });
  });

  describe("whose files are asked for", () => {
    /**
     * @description
     * Have the file input answer with files, as the user picking them would
     *
     * @param files - The files, none when the user gives up
     */
    function pick(...files: ReadonlyArray<File>): void {
      vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
        Object.defineProperty(this, "files", { value: files });
        this.dispatchEvent(new Event(files.length === 0 ? "cancel" : "change"));
      });
    }

    beforeEach(async () => {
      missing.add(-2000);
      await openCustoms([CHAIR]);
      toasts.length = 0;
    });

    afterEach(() => vi.restoreAllMocks());

    it("should be taken in once both files are given", async () => {
      takeCustom.mockResolvedValue({ entry: CHAIR, problems: [] });
      pick(TEXTURES, SHAPE);
      await askForCustomFiles(CHAIR);

      expect(takeCustom).toHaveBeenCalledWith({ model: -2000, base: CHAIR.base }, { name: "chair.dff", file: SHAPE }, { name: "chair.txd", file: TEXTURES });
      expect(useCustomStore.getState().statuses.get(-2000)?.isMissing).toBe(false);
      expect(useDialogStore.getState().customs).toBe(false);
    });

    it("should be asked for in the dialog when one of the two is not given, or the game would refuse them, and that be said", async () => {
      pick(SHAPE);
      await askForCustomFiles(CHAIR);

      expect(toasts.at(-1)?.description).toBe("model-2000 needs two files, chosen together: its model file (.dff) and its texture dictionary (.txd).");
      expect(useDialogStore.getState()).toMatchObject({ customs: true, giving: -2000 });

      useDialogStore.getState().closeCustoms();
      takeCustom.mockResolvedValue({ entry: null, problems: ["The model file is not one the game reads."] });
      pick(SHAPE, TEXTURES);
      await askForCustomFiles(CHAIR);

      expect(toasts.at(-1)?.description).toBe("The model file is not one the game reads.");
      expect(useDialogStore.getState().customs).toBe(true);
    });

    it("should be left alone when the user gives up", async () => {
      pick();
      await askForCustomFiles(CHAIR);

      expect(toasts).toEqual([]);
      expect(useDialogStore.getState().customs).toBe(false);
    });
  });
});
