import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IScene } from "../types/scene.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { TEST_SCENES } from "../../test/scenes.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_BACKGROUND, PICTURE_MAX_BYTES } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { findWork, takeWork } from "../tabs/work.helper.ts";
import { choosePicture, copyPicture, dropPicture, loadPicture, showBackground, showOwnPicture, showScene, takePicture } from "./picture.helper.ts";



const RECORD = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

let fake: IFakeIndexedDb;
let picked: File | null;
let asked: Array<IAskedToast>;
let stop: () => void;

/**
 * @description
 * Make a file as the user picks one
 *
 * @param name - What the file is called
 * @param bytes - What it holds
 * @returns The file
 */
function file(name: string, bytes: ReadonlyArray<number> = [1, 2, 3]): File {
  return new File([Uint8Array.from(bytes)], name, { type: "image/png" });
}

/**
 * @description
 * Read what the toasts said so far, and what each was for
 *
 * @returns What each toast says and its tone, in order
 */
function toasts(): ReadonlyArray<readonly [string, string]> {
  return asked.map(toast => [toast.description, toast.type] as const);
}

vi.mock("../consts/scene.const.ts", async original => ({
  ...await original<typeof import("../consts/scene.const.ts")>(),
  SCENES: (await import("../../test/scenes.ts")).TEST_SCENES,
}));

vi.mock("../file/file.helper.ts", async original => ({
  ...await original<typeof import("../file/file.helper.ts")>(),
  pickFile: async () => picked,
}));

describe("the picture a project is laid over", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    picked = null;
    vi.stubGlobal("indexedDB", fake.factory);

    // The browser decodes whatever starts as a PNG does, and refuses the rest.
    vi.stubGlobal("createImageBitmap", vi.fn(async (blob: Blob) => {
      const bytes = new Uint8Array(await blob.arrayBuffer());

      if (bytes[0] !== 137) {
        throw new DOMException("The source image could not be decoded.", "InvalidStateError");
      }

      return { width: 640, height: 448 };
    }));

    useProjectStore.getState().open("one");
    ({ toasts: asked, stop } = recordToasts());
  });

  afterEach(() => {
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  describe("read as a project is opened", () => {
    it("should show the picture the browser keeps for the project", async () => {
      await writePicture("one", RECORD);
      await loadPicture("one");

      expect(usePictureStore.getState().picture).toMatchObject({ name: "server.png", width: 640, height: 448 });
    });

    it("should be brought down to the largest screen along each axis it is longer on, and let go of as it was", async () => {
      const close = vi.fn();
      const decode = vi.fn(async (_source: unknown, options?: ImageBitmapOptions) => ({ width: options?.resizeWidth ?? 20000, height: options?.resizeHeight ?? 1000, close }));

      vi.stubGlobal("createImageBitmap", decode);
      await writePicture("one", RECORD);
      await loadPicture("one");

      expect(decode.mock.calls[1]?.[1]).toEqual({ resizeWidth: 7680, resizeHeight: 1000, resizeQuality: "high" });
      expect(close).toHaveBeenCalledOnce();
      expect(usePictureStore.getState().picture).toMatchObject({ width: 7680, height: 1000 });
    });

    it("should show none for a project the browser keeps no picture for, in place of the one that showed", async () => {
      usePictureStore.getState().show({ name: "other.png", width: 1, height: 1, image: {} as CanvasImageSource });
      await loadPicture("one");

      expect(usePictureStore.getState().picture).toBeNull();
    });

    it("should show none when what the browser keeps is no picture it reads", async () => {
      await writePicture("one", { ...RECORD, bytes: Uint8Array.from([0, 1]) });
      await loadPicture("one");

      expect(usePictureStore.getState().picture).toBeNull();
    });

    it("should be with the project it is of when it arrives after another was gone to, and not behind the other", async () => {
      await writePicture("one", RECORD);

      const loading = loadPicture("one");

      useProjectStore.getState().open("two");
      useTabsStore.getState().arrange([{ id: "one", name: "One", work: takeWork(), isAway: false, isBehind: false, isNew: false, isPinned: false }]);
      await loading;

      expect(usePictureStore.getState().picture).toBeNull();
      expect(findWork("one")?.picture?.name).toBe("server.png");
    });
  });

  describe("chosen by the user", () => {
    it("should show the picture behind the TextDraws, and keep it in the browser beside the project", async () => {
      picked = file("server.png", [137, 80, 78, 71]);
      await choosePicture();

      expect(usePictureStore.getState().picture).toMatchObject({ name: "server.png", width: 640, height: 448 });
      expect(useViewStore.getState().background.kind).toBe(EBackground.PICTURE);
      expect((await readPicture("one"))[1]).toEqual(RECORD);
      expect(toasts()).toEqual([]);
    });

    it("should keep the color the background has for when it shows one", async () => {
      useViewStore.getState().setBackground({ kind: EBackground.COLOR, color: 0x112233FF });
      picked = file("server.png", [137, 80, 78, 71]);
      await choosePicture();

      expect(useViewStore.getState().background).toStrictEqual({ kind: EBackground.PICTURE, color: 0x112233FF });
    });

    it("should change nothing when the user gives up", async () => {
      await choosePicture();

      expect(usePictureStore.getState().picture).toBeNull();
      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
      expect(toasts()).toEqual([]);
    });

    it("should refuse a file that is no picture the browser reads, and say so", async () => {
      picked = file("notes.txt", [104, 105]);
      await choosePicture();

      expect(usePictureStore.getState().picture).toBeNull();
      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
      expect((await readPicture("one"))[1]).toBeNull();
      expect(toasts()).toEqual([["notes.txt is no picture this browser can show. Try a PNG, a JPEG or a WebP.", "error"]]);
    });

    it("should refuse a file that is too large, without reading it", async () => {
      picked = file("huge.png");
      Object.defineProperty(picked, "size", { value: PICTURE_MAX_BYTES + 1 });
      await choosePicture();

      expect(usePictureStore.getState().picture).toBeNull();
      expect(toasts()).toEqual([["huge.png is too large. A picture can have 32 MB at most.", "error"]]);
    });

    it("should lie behind the project it was chosen for when another is gone to meanwhile, and not behind that", async () => {
      picked = file("server.png", [137, 80, 78, 71]);

      // The other project is opened as the browser decodes the picture.
      vi.mocked(createImageBitmap).mockImplementationOnce(async () => {
        useTabsStore.getState().arrange([{ id: "one", name: "One", work: takeWork(), isAway: false, isBehind: false, isNew: false, isPinned: false, isStart: true }]);
        useProjectStore.getState().open("two");

        return { width: 640, height: 448, close: () => {} };
      });

      await choosePicture();

      expect(usePictureStore.getState().picture).toBeNull();
      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
      expect((await readPicture("one"))[1]).toEqual(RECORD);
      expect((await readPicture("two"))[1]).toBeNull();
      expect(findWork("one")).toMatchObject({ picture: { name: "server.png" }, view: { background: { kind: EBackground.PICTURE } } });
      // The project is begun with that.
      expect(useTabsStore.getState().tabs.map(({ isStart }) => isStart)).toEqual([undefined]);
    });

    it("should be the one that was chosen last, however long one before it is read", async () => {
      const reads: Array<() => void> = [];

      vi.stubGlobal("createImageBitmap", async () => new Promise((resolve) => {
        reads.push(() => resolve({ width: 640, height: 448 }));
      }));

      const [first, second] = ["large.png", "small.png"].map(async (name) => {
        picked = file(name, [137]);

        return choosePicture();
      });

      await vi.waitFor(() => expect(reads).toHaveLength(2));
      reads[1]?.();
      await second;
      reads[0]?.();
      await first;

      expect(usePictureStore.getState().picture?.name).toBe("small.png");
      expect((await readPicture("one"))[1]?.name).toBe("small.png");
    });

    it("should be put back behind the project it was dropped on, whichever is on by then", async () => {
      await writePicture("one", { ...RECORD, name: "old.png" });
      await dropPicture(file("new.png", [137, 80, 78, 71]));
      useTabsStore.getState().arrange([{ id: "one", name: "One", work: takeWork(), isAway: false, isBehind: false, isNew: false, isPinned: false }]);
      useProjectStore.getState().open("two");
      usePictureStore.getState().show({ name: "other.png", width: 1, height: 1, image: {} as CanvasImageSource });
      asked.at(-1)?.actionProps?.onClick();

      await vi.waitFor(() => expect(findWork("one")?.picture?.name).toBe("old.png"));

      expect(findWork("one")?.view.background.kind).toBe(EBackground.BLACK);
      expect(usePictureStore.getState().picture?.name).toBe("other.png");
    });

    it("should show the picture all the same when the browser cannot keep it, and say that it is not kept", async () => {
      fake.full = true;
      picked = file("server.png", [137, 80, 78, 71]);
      await choosePicture();

      expect(usePictureStore.getState().picture).not.toBeNull();
      expect(useViewStore.getState().background.kind).toBe(EBackground.PICTURE);
      expect(toasts()[0]?.[0]).toContain("The picture is behind the TextDraws, but this browser could not keep it with the project, and it is gone once the project is left.");
    });
  });

  describe("what the screen shows", () => {
    it("should be set, with the color kept", () => {
      useViewStore.getState().setBackground({ kind: EBackground.BLACK, color: 0x112233FF });
      showBackground(EBackground.CHECKERBOARD);

      expect(useViewStore.getState().background).toEqual({ kind: EBackground.CHECKERBOARD, color: 0x112233FF });
    });

    it("should read the picture the browser kept for the project when it is laid over a picture again", async () => {
      await writePicture("one", RECORD);
      showBackground(EBackground.PICTURE);

      await vi.waitFor(() => expect(usePictureStore.getState().picture).not.toBeNull());
    });

    it("should leave the picture that shows alone", () => {
      const picture = { name: "server.png", width: 1, height: 1, image: {} as CanvasImageSource };

      usePictureStore.getState().show(picture);
      showBackground(EBackground.PICTURE);

      expect(usePictureStore.getState().picture).toBe(picture);
    });
  });

  describe("following its project", () => {
    it("should be copied to the copy of a project", async () => {
      await writePicture("one", RECORD);
      await copyPicture("one", "two");

      expect((await readPicture("two"))[1]).toEqual(RECORD);
      expect((await readPicture("one"))[1]).toEqual(RECORD);
    });

    it("should say so when the browser has no room for the copy", async () => {
      await writePicture("one", RECORD);
      fake.full = true;
      await copyPicture("one", "two");

      expect(toasts()).toEqual([[expect.stringMatching(/^This browser could not keep the picture of the project\. The storage of this browser is full\./), "error"]]);
    });

    it("should copy nothing from a project that has none", async () => {
      await copyPicture("one", "two");

      expect((await readPicture("two"))[1]).toBeNull();
    });

    it("should be taken out of the browser with its project, and handed back", async () => {
      await writePicture("one", RECORD);

      expect(await takePicture("one")).toEqual(RECORD);
      expect((await readPicture("one"))[1]).toBeNull();
      expect(await takePicture("one")).toBeNull();
    });
  });

  describe("a picture of San Andreas", () => {
    const [desert, base] = TEST_SCENES as readonly [IScene, IScene];
    let answer: (name: string) => Promise<object>;

    beforeEach(() => {
      answer = async () => ({ ok: true, blob: async () => new Blob([RECORD.bytes]) });
      vi.stubGlobal("fetch", vi.fn(async (url: string) => answer(url)));
    });

    it("should lie behind the TextDraws once it is there, with what lay there before until then", async () => {
      const showing = showScene(desert);

      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);

      await showing;

      expect(useViewStore.getState().background).toMatchObject({ kind: EBackground.PICTURE, scene: "desert" });
      expect(usePictureStore.getState().picture).toMatchObject({ name: "Desert", isCover: true });
    });

    it("should be the last of several that are picked, whichever arrives first", async () => {
      let arrive: () => void = () => {};

      answer = async url => new Promise((resolve) => {
        const settle = (): void => resolve({ ok: true, blob: async () => new Blob([RECORD.bytes]) });

        if (url.includes("desert")) {
          arrive = settle;
        }
        else {
          settle();
        }
      });

      const slow = showScene(desert);

      await showScene(base);
      arrive();
      await slow;

      expect(useViewStore.getState().background.scene).toBe("base");
      expect(usePictureStore.getState().picture?.name).toBe("Desert base");
      expect(toasts()).toEqual([]);
    });

    it("should come to its own project where another picture is picked for another one meanwhile", async () => {
      const arrivals: Array<() => void> = [];

      answer = async () => new Promise((resolve) => {
        arrivals.push(() => resolve({ ok: true, blob: async () => new Blob([RECORD.bytes]) }));
      });

      const shown = showScene(TEST_SCENES[0]!);

      useTabsStore.getState().arrange([{ id: "one", name: "One", work: takeWork(), isAway: false, isBehind: false, isNew: false, isPinned: false }]);
      useProjectStore.getState().open("two");

      const other = showScene(TEST_SCENES[1]!);

      arrivals.forEach(arrive => arrive());
      await Promise.all([shown, other]);

      expect(findWork("one")?.picture?.name).toBe(TEST_SCENES[0]?.title);
      expect(usePictureStore.getState().picture?.name).toBe(TEST_SCENES[1]?.title);
    });

    it("should give way to a color or to black that is picked while it is on its way, and say nothing of it", async () => {
      let settle: (isThere: boolean) => void = () => {};

      answer = async () => new Promise((resolve, reject) => {
        settle = isThere => isThere ? resolve({ ok: true, blob: async () => new Blob([RECORD.bytes]) }) : reject(new TypeError("Failed to fetch"));
      });

      for (const isThere of [true, false]) {
        useViewStore.getState().setBackground(DEFAULT_BACKGROUND);

        const slow = showScene(desert);

        showBackground(EBackground.WHITE);
        settle(isThere);
        await slow;

        expect(useViewStore.getState().background.kind).toBe(EBackground.WHITE);
        expect(usePictureStore.getState().picture).toBeNull();
        expect(toasts()).toEqual([]);
      }
    });

    it("should come all the same when the pictures were asked for in the panel meanwhile, and stay when the user's own is read after it", async () => {
      let arrive: () => void = () => {};
      let decode: () => void = () => {};

      await writePicture("one", RECORD);
      answer = async () => new Promise((resolve) => {
        arrive = () => resolve({ ok: true, blob: async () => new Blob([RECORD.bytes]) });
      });
      vi.mocked(createImageBitmap).mockImplementationOnce(async () => new Promise((resolve) => {
        decode = () => resolve({ width: 640, height: 448, close: () => {} });
      }));

      const showing = showScene(desert);

      showBackground(EBackground.PICTURE);
      await vi.waitFor(() => expect(createImageBitmap).toHaveBeenCalledOnce());
      arrive();
      await showing;
      decode();
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(usePictureStore.getState().picture?.name).toBe("Desert");
      expect(useViewStore.getState().background.scene).toBe("desert");
    });

    it("should change nothing when it cannot be had, and say so with the way to try again", async () => {
      answer = async () => {
        throw new TypeError("Failed to fetch");
      };
      await showScene(desert);

      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
      expect(toasts()).toEqual([["The picture of Desert could not be loaded. Look at your connection and try again.", "error"]]);
      expect(asked[0]?.actionProps?.children).toBe("Try again");
    });

    it("should be there again as its project is opened, by the name the project keeps", async () => {
      useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0xFF, scene: "desert" });
      await writePicture("one", RECORD);
      await loadPicture("one");

      expect(usePictureStore.getState().picture?.name).toBe("Desert");
    });

    it("should not be fetched for a project that keeps its name while it shows something else, until it shows a picture again", async () => {
      useViewStore.getState().setBackground({ kind: EBackground.CHECKERBOARD, color: 0xFF, scene: "desert" });
      await loadPicture("one");

      expect(fetch).not.toHaveBeenCalled();

      showBackground(EBackground.PICTURE);

      await vi.waitFor(() => expect(usePictureStore.getState().picture?.name).toBe("Desert"));
    });

    it("should not take the place of one that was picked while it was on its way as the project was opened", async () => {
      let arrive: () => void = () => {};

      answer = async url => new Promise((resolve) => {
        const settle = (): void => resolve({ ok: true, blob: async () => new Blob([RECORD.bytes]) });

        if (url.includes("desert")) {
          arrive = settle;
        }
        else {
          settle();
        }
      });
      useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0xFF, scene: "desert" });

      const opening = loadPicture("one");

      await showScene(base);
      arrive();
      await opening;

      expect(usePictureStore.getState().picture?.name).toBe("Desert base");
    });

    it("should say nothing of one that cannot be had once another was picked", async () => {
      let fail: () => void = () => {};

      answer = async url => url.includes("desert")
        ? new Promise((_, reject) => {
            fail = () => reject(new TypeError("Failed to fetch"));
          })
        : { ok: true, blob: async () => new Blob([RECORD.bytes]) };

      const slow = showScene(desert);

      await showScene(base);
      fail();
      await slow;

      expect(toasts()).toEqual([]);
      expect(usePictureStore.getState().picture?.name).toBe("Desert base");
    });

    it("should be the one the project was started again with last, whichever arrives first, and none over black", async () => {
      const arrivals: Array<() => void> = [];

      answer = async () => new Promise((resolve) => {
        arrivals.push(() => resolve({ ok: true, blob: async () => new Blob([RECORD.bytes]) }));
      });

      const over = (scene: string | null): Promise<void> => {
        useViewStore.getState().setBackground(scene === null ? DEFAULT_BACKGROUND : { ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene });

        return loadPicture(useProjectStore.getState().id);
      };
      const loads = [over("desert"), over("base")];

      arrivals[1]?.();
      await loads[1];

      expect(usePictureStore.getState().picture?.name).toBe("Desert base");

      arrivals[0]?.();
      await loads[0];

      expect(usePictureStore.getState().picture?.name).toBe("Desert base");

      const last = over("desert");

      void over(null);
      arrivals[2]?.();
      await last;

      expect(usePictureStore.getState().picture).toBeNull();
    });

    it("should be black for a name this version has no picture of, which the project keeps", async () => {
      useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0xFF, scene: "liberty-city" });
      await loadPicture("one");

      expect(usePictureStore.getState().picture).toBeNull();
      expect(useViewStore.getState().background.scene).toBe("liberty-city");
      expect(fetch).not.toHaveBeenCalled();
    });

    it("should give way to the picture of the user's own the browser still keeps, and stay where it keeps none, with the way to choose one", async () => {
      await writePicture("one", RECORD);
      await showScene(desert);
      await showOwnPicture();

      expect(usePictureStore.getState().picture?.name).toBe("server.png");
      expect(useViewStore.getState().background).toStrictEqual({ kind: EBackground.PICTURE, color: DEFAULT_BACKGROUND.color });

      await showScene(desert);
      await takePicture("one");
      await showOwnPicture();

      expect(usePictureStore.getState().picture?.name).toBe("Desert");
      expect(toasts()).toEqual([["This browser no longer has your picture for this project.", "error"]]);
      expect(asked[0]?.actionProps?.children).toBe("Choose a picture");

      picked = file("mine.png", [137, 80]);
      await choosePicture();

      expect(usePictureStore.getState().picture?.name).toBe("mine.png");
      expect(useViewStore.getState().background).not.toHaveProperty("scene");
    });
  });
});
