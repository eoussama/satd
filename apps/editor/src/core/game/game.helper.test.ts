import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { usePreviewStore } from "../../state/preview.state.ts";
import { createDrop, createFolderHandle, createInputFiles } from "../../test/folder.ts";
import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { buildDictionary, buildGameFiles, buildSprite } from "../../test/game.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { toListing } from "../../test/listing.ts";
import { buildModelFiles } from "../../test/models.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { recordToasts } from "../../test/toasts.ts";
import { NOTHING_FOUND } from "../consts/game-message.const.ts";
import { GAME_FILE_PREFIX } from "../consts/game.const.ts";
import { GAME_STORE } from "../consts/storage.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { ESetupPage } from "../enums/setup-page.enum.ts";
import { watchPreviews } from "../preview/previews.helper.ts";
import { closeDatabase, transact } from "../storage/database.helper.ts";
import { readGameFolder, readGameIndex, writeGameFolder } from "../storage/game.helper.ts";
import { bringFolderBack, followGame, forgetGame, pickGameFolder, readGame, readGameAgain, restoreGame, takeGameDrop, takeGameInput } from "./game.helper.ts";
import { createGameService } from "./service.helper.ts";
import { requestTextures, resetTextures, TEXTURES } from "./textures.helper.ts";



vi.mock("./client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

// The storage is used as it is, with one function watched: the one that reads the handle of the folder back.
// A real handle comes out of the browser's storage with what it does. The copy the test environment makes of one does not.
vi.mock("../storage/game.helper.ts", async (original) => {
  const actual = await original<typeof import("../storage/game.helper.ts")>();

  return { ...actual, readGameFolder: vi.fn(actual.readGameFolder) };
});

const FILES = buildGameFiles();
const OTHER = new Map(FILES).set("models/hud.txd", buildDictionary([buildSprite("radardisc", 16, [250, 250, 250, 255], [10, 10, 10, 255])]));
const MODELS = new Map([...FILES, ...buildModelFiles()]);
const HOLIDAY = new Map([["photo.jpg", Uint8Array.from([1])]]);
const SHEETS = { sheets: [EFontSheet.FONT1], libraries: [], sprites: [], buttons: [] };

let fake: IFakeIndexedDb;
let toasts: Array<IAskedToast>;
let stop: () => void;

/**
 * @description
 * Wait for what was asked of the service to have arrived
 *
 * @returns A promise that settles once every answer that was on its way is taken
 */
async function settle(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * @description
 * Read what the toasts said so far
 *
 * @returns What each toast says, in order
 */
function said(): Array<string> {
  return toasts.map(toast => toast.description);
}

describe("the user's game", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    TEST_SERVICE.current = createGameService(() => 1000);
    resetTextures();
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => {
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  describe("reading a listing", () => {
    it("should take what is known of the game, with its widths in force, and say that the files were read", async () => {
      expect(await readGame(toListing(FILES), EGameReading.REPLACE)).toBe(true);

      const { game, data, reading, failure } = useGameStore.getState();

      expect(game?.root).toBe("GTA San Andreas");
      expect(game?.files).toBe(5);
      expect(data).toEqual(TEST_FONT_DATA);
      expect(reading).toBeNull();
      expect(failure).toBeNull();
      expect(said()).toEqual(["Your game's files were read. The editor draws with them now."]);
    });

    it("should tell the game store how far the reading is as it goes", async () => {
      const seen: Array<string | null> = [];
      const unsubscribe = useGameStore.subscribe(state => state.reading !== null && seen.push(state.reading.path));

      await readGame(toListing(FILES), EGameReading.REPLACE);
      unsubscribe();

      expect(seen[0]).toBeNull();
      expect(seen).toContain("data/fonts.dat");
      expect(seen).toContain("models/txd/LD_TEST.txd");
    });

    it("should change nothing for a listing that holds nothing the editor reads, and say so", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);

      expect(await readGame(toListing(HOLIDAY), EGameReading.REPLACE)).toBe(false);
      expect(useGameStore.getState().failure).toBe(NOTHING_FOUND);
      expect(useGameStore.getState().game?.files).toBe(5);
      expect(useGameStore.getState().reading).toBeNull();
      expect(toasts.at(-1)).toMatchObject({ description: NOTHING_FOUND, type: "error" });
    });

    it("should change nothing for files the game would refuse, and say what is wrong with them", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);

      expect(await readGame(toListing(new Map([["models/txd/LD_ODD.txd", Uint8Array.from([1, 2])]])), EGameReading.REPLACE)).toBe(false);
      expect(useGameStore.getState().failure).toMatch(/^None of the files found there is one the game reads\. .* models\/txd\/ld_odd\.txd is not a texture dictionary the game reads\./);
      expect(useGameStore.getState().game?.files).toBe(5);
    });

    it("should say it in the settings alone while they are open on the game, where it is in front of the user", async () => {
      useDialogStore.getState().openSettings(ESettingsSection.GAME);
      await readGame(toListing(HOLIDAY), EGameReading.REPLACE);

      expect(useGameStore.getState().failure).toBe(NOTHING_FOUND);
      expect(said()).toEqual([]);
    });

    it("should leave it to the setup to say what comes of the files while that shows its page for them, and to a toast on the other one", async () => {
      useDialogStore.getState().openDialog(EDialog.SETUP);
      useDialogStore.getState().turnSetup(ESetupPage.GAME);
      await readGame(toListing(HOLIDAY), EGameReading.REPLACE);

      expect(useGameStore.getState().failure).toBe(NOTHING_FOUND);

      await readGame(toListing(FILES), EGameReading.REPLACE);

      expect(useGameStore.getState().game?.files).toBe(5);
      expect(said()).toEqual([]);

      useDialogStore.getState().turnSetup(ESetupPage.CHOICES);
      await readGame(toListing(HOLIDAY), EGameReading.REPLACE);

      expect(said()).toEqual([NOTHING_FOUND]);

      useDialogStore.getState().closeDialog();
      await readGame(toListing(FILES), EGameReading.REPLACE);

      expect(said().slice(1)).toEqual(["Your game's files were read. The editor draws with them now."]);
    });

    it("should say why when the worker cannot read the files", async () => {
      TEST_SERVICE.current = { ...TEST_SERVICE.current!, read: async () => Promise.reject(new Error("The worker that reads the game's files stopped.")) };

      expect(await readGame(toListing(FILES), EGameReading.REPLACE)).toBe(false);
      expect(useGameStore.getState().failure).toBe("The game's files could not be read. The worker that reads the game's files stopped.");
      expect(useGameStore.getState().game).toBeNull();
    });

    it("should say how many files are new beside the ones that were kept", async () => {
      const star = buildDictionary([buildSprite("star", 8, [1, 2, 3, 255], [4, 5, 6, 255])]);

      await readGame(toListing(FILES), EGameReading.REPLACE);
      await readGame(toListing(new Map(FILES).set("models/txd/LD_ONE.txd", star)), EGameReading.REFRESH);
      await readGame(toListing(new Map(OTHER).set("models/txd/LD_TWO.txd", star).set("models/txd/LD_SIX.txd", star)), EGameReading.REFRESH);

      expect(said().slice(1)).toEqual(["Your game folder was read again. 1 file is new since the last time. The editor draws with it now.", "Your game folder was read again. 1 file changed since the last time, and 2 are new. The editor draws with them now."]);
    });

    it("should say how many files had changed when the folder is read again", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await readGame(toListing(FILES), EGameReading.REFRESH);
      await readGame(toListing(OTHER), EGameReading.REFRESH);

      expect(said().slice(1)).toEqual(["Your game folder was read again. Nothing in it has changed since the last time.", "Your game folder was read again. 1 file changed since the last time. The editor draws with it now."]);
    });

    it("should say that the files could not be kept when the browser has no room, and know them all the same", async () => {
      fake.full = true;
      await readGame(toListing(FILES), EGameReading.REPLACE);

      expect(useGameStore.getState().game?.unkept).toMatch(/full/);
      expect(toasts[0]?.type).toBe("error");
      expect(toasts[0]?.description).toMatch(/^Your game's files were read, but this browser could not keep them\. .* They are in use until this window is closed, and have to be given again after that\.$/);
    });

    it("should let go of what the files that were known call the models", async () => {
      useModelStore.getState().take(new Map([[1500, "test_crate"]]));
      await readGame(toListing(FILES), EGameReading.REPLACE);

      expect(useModelStore.getState().names.size).toBe(0);
    });

    it("should let go of the textures that were decoded from the files that were known", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      requestTextures(SHEETS);
      await settle();

      expect(TEXTURES.sheets.size).toBe(1);

      await readGame(toListing(OTHER), EGameReading.REFRESH);

      expect(TEXTURES.sheets.size).toBe(0);
    });
  });

  describe("a later visit", () => {
    it("should start from what the browser kept, with the widths of the game in force", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      useGameStore.setState(useGameStore.getInitialState(), true);
      TEST_SERVICE.current = createGameService(() => 2000);

      await restoreGame();

      expect(useGameStore.getState().game?.readAt).toBe(1000);
      expect(useGameStore.getState().data).toEqual(TEST_FONT_DATA);
      expect(useGameStore.getState().hasFolder).toBe(false);
    });

    it("should know that the browser keeps a handle of the folder", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await writeGameFolder(createFolderHandle(FILES));
      useGameStore.setState(useGameStore.getInitialState(), true);

      await restoreGame();

      expect(useGameStore.getState().hasFolder).toBe(true);
    });

    it("should say that a font file the browser kept is gone, and start with the rest", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await transact(GAME_STORE, "readwrite", store => store.delete(`${GAME_FILE_PREFIX}data/fonts.dat`));
      useGameStore.setState(useGameStore.getInitialState(), true);
      TEST_SERVICE.current = createGameService(() => 2000);

      await restoreGame();

      expect(useGameStore.getState().game?.data).toBeNull();
      expect(toasts.at(-1)).toMatchObject({ description: "data/fonts.dat could not be read. This browser no longer keeps it. Read your game folder again to have it back.", type: "error" });
    });

    it("should know nothing of the game while the browser keeps nothing of it, and start no worker to find that out", async () => {
      const restore = vi.fn(TEST_SERVICE.current!.restore);

      TEST_SERVICE.current = { ...TEST_SERVICE.current!, restore };

      await restoreGame();

      expect(restore).not.toHaveBeenCalled();
      expect(useGameStore.getState().game).toBeNull();
      expect(useGameStore.getState().data).toBe(APPROXIMATE_FONT_DATA);
    });

    it("should know nothing of the game when the worker does not answer", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      useGameStore.setState(useGameStore.getInitialState(), true);
      TEST_SERVICE.current = { ...TEST_SERVICE.current!, restore: async () => Promise.reject(new Error("Script error.")) };

      await restoreGame();

      expect(useGameStore.getState().game).toBeNull();
    });
  });

  describe("the directory picker", () => {
    it("should read the folder the user picks, and keep its handle for the next time", async () => {
      const handle = createFolderHandle(FILES);

      vi.stubGlobal("showDirectoryPicker", async () => handle);
      await pickGameFolder(EGameReading.REPLACE);

      expect(useGameStore.getState().game?.root).toBe("GTA San Andreas");
      expect(useGameStore.getState().hasFolder).toBe(true);
      expect((await readGameFolder())[1]).toMatchObject({ kind: "directory", name: "GTA San Andreas" });
    });

    it("should do nothing when the user closes the picker without picking", async () => {
      vi.stubGlobal("showDirectoryPicker", async () => {
        throw new DOMException("The user aborted a request.", "AbortError");
      });
      await pickGameFolder(EGameReading.REPLACE);

      expect(useGameStore.getState().game).toBeNull();
      expect(useGameStore.getState().failure).toBeNull();
      expect(said()).toEqual([]);
    });

    it("should say why the folder could not be opened", async () => {
      vi.stubGlobal("showDirectoryPicker", async () => {
        throw new DOMException("The request is not allowed.", "SecurityError");
      });
      await pickGameFolder(EGameReading.REPLACE);

      expect(useGameStore.getState().failure).toBe("The folder could not be opened. The browser did not let SATD use it.");
    });

    it("should keep no handle of a folder that gave nothing", async () => {
      vi.stubGlobal("showDirectoryPicker", async () => createFolderHandle(HOLIDAY, "Holiday"));
      await pickGameFolder(EGameReading.REPLACE);

      expect(useGameStore.getState().hasFolder).toBe(false);
      expect((await readGameFolder())[1]).toBeNull();
    });
  });

  describe("reading the folder again", () => {
    it("should read it through the handle the browser keeps, once the user lets the editor in again", async () => {
      const requestPermission = vi.fn(async () => "granted" as const);

      await readGame(toListing(FILES), EGameReading.REPLACE);
      vi.mocked(readGameFolder).mockResolvedValueOnce([null, Object.assign(createFolderHandle(OTHER), { requestPermission })]);

      await readGameAgain();

      expect(requestPermission).toHaveBeenCalledWith({ mode: "read" });
      expect(said().at(-1)).toBe("Your game folder was read again. 1 file changed since the last time. The editor draws with it now.");
      expect(useGameStore.getState().asking).toBeNull();
    });

    it("should have the folder asked for when the browser keeps no handle of it", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await readGameAgain();

      expect(useGameStore.getState().asking).toBe(EGameReading.REFRESH);
      expect(useGameStore.getState().failure).toBeNull();
      expect(said()).toHaveLength(1);
    });

    it("should have the folder asked for when the user does not let the editor in again", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      vi.mocked(readGameFolder).mockResolvedValueOnce([null, Object.assign(createFolderHandle(OTHER), { requestPermission: async () => "denied" as const })]);
      await readGameAgain();

      expect(useGameStore.getState().asking).toBe(EGameReading.REFRESH);
      expect(useGameStore.getState().reading).toBeNull();
    });

    it("should have the folder asked for when it is no longer where it was, and say why", async () => {
      const moved = Object.assign(createFolderHandle(FILES), {
        entries: () => {
          throw new DOMException("It could not be found.", "NotFoundError");
        },
      });

      await readGame(toListing(FILES), EGameReading.REPLACE);
      vi.mocked(readGameFolder).mockResolvedValueOnce([null, moved]);
      await readGameAgain();

      expect(useGameStore.getState().asking).toBe(EGameReading.REFRESH);
      expect(useGameStore.getState().failure).toBe("The folder could not be read again. It was moved, renamed or deleted.");
      expect(useGameStore.getState().reading).toBeNull();
      expect(useGameStore.getState().game?.files).toBe(5);
    });
  });

  describe("bringing the folder back for the archives of models", () => {
    /**
     * @description
     * Read the folder with models of the tests, and start anew from what the browser kept of it
     *
     * @param files - The files of the folder
     * @returns A promise that settles once what the browser kept is known
     */
    async function revisit(files: typeof FILES = MODELS): Promise<void> {
      await readGame(toListing(files), EGameReading.REPLACE);
      TEST_SERVICE.current = createGameService(() => 2000);
      await restoreGame();
    }

    it("should take one click where the browser keeps a handle of the folder, with nothing read again", async () => {
      const requestPermission = vi.fn(async () => "granted" as const);

      await revisit();
      expect(useGameStore.getState().game?.archives).toBe(EArchiveReach.AWAY);

      vi.mocked(readGameFolder).mockResolvedValueOnce([null, Object.assign(createFolderHandle(MODELS), { requestPermission })]);
      await bringFolderBack();

      const { game, reading, asking } = useGameStore.getState();

      expect(requestPermission).toHaveBeenCalledWith({ mode: "read" });
      expect(game?.archives).toBe(EArchiveReach.AT_HAND);
      expect(game?.readAt).toBe(1000);
      expect([reading, asking, useDialogStore.getState().settings]).toEqual([null, null, false]);
      expect(said()).toEqual(["Your game's files were read. The editor draws with them now."]);
    });

    it("should lead to the settings, which ask for the folder, without a handle and when the user does not let the editor in", async () => {
      await revisit();
      await bringFolderBack();

      expect(useGameStore.getState().asking).toBe(EGameReading.REFRESH);
      expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME });

      useGameStore.getState().ask(null);
      useDialogStore.getState().closeSettings();
      vi.mocked(readGameFolder).mockResolvedValueOnce([null, Object.assign(createFolderHandle(MODELS), { requestPermission: async () => "denied" as const })]);
      await bringFolderBack();

      expect(useGameStore.getState().asking).toBe(EGameReading.REFRESH);
      expect(useGameStore.getState().failure).toBeNull();
    });

    it("should say that the folder is no longer where it was, and ask for it", async () => {
      await revisit();
      vi.mocked(readGameFolder).mockResolvedValueOnce([null, createFolderHandle(HOLIDAY)]);
      await bringFolderBack();

      expect(useGameStore.getState().asking).toBe(EGameReading.REFRESH);
      expect(useGameStore.getState().failure).toMatch(/^Your game folder is no longer where it was\./);
      expect(useGameStore.getState().reading).toBeNull();
    });

    it("should read a folder again that was read before the editor looked for models", async () => {
      await revisit();
      useGameStore.getState().take({ ...useGameStore.getState().game!, archives: EArchiveReach.UNREAD });
      vi.mocked(readGameFolder).mockResolvedValueOnce([null, createFolderHandle(MODELS)]);
      await bringFolderBack();

      expect(useGameStore.getState().game).toMatchObject({ archives: EArchiveReach.AT_HAND, readAt: 2000 });
    });

    it("should need no click where the browser lets the editor in on every visit", async () => {
      await readGame(toListing(MODELS), EGameReading.REPLACE);
      TEST_SERVICE.current = createGameService(() => 2000);
      vi.mocked(readGameFolder).mockResolvedValueOnce([null, Object.assign(createFolderHandle(MODELS), { queryPermission: async () => "granted" as const })]);
      await restoreGame();

      await vi.waitFor(() => expect(useGameStore.getState().game?.archives).toBe(EArchiveReach.AT_HAND));
    });

    it("should have the previews shown that were missing for want of the folder", async () => {
      await revisit();
      useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "car", name: "Car", font: EFont.PREVIEW, textSize: { x: 64, y: 64 }, preview: { model: 411 } })));

      const unwatch = watchPreviews();

      await vi.waitFor(() => expect(usePreviewStore.getState().notes.get("car")?.lack).toBe(EPreviewLack.AWAY));

      vi.mocked(readGameFolder).mockResolvedValueOnce([null, createFolderHandle(MODELS)]);
      await bringFolderBack();
      await vi.waitFor(() => expect(TEXTURES.previews.has("car")).toBe(true));

      expect(usePreviewStore.getState().notes.get("car")).toEqual({ model: 411, lack: null, reasons: [] });
      unwatch();
    });
  });

  describe("a file input", () => {
    it("should read the folder it was given", async () => {
      await takeGameInput(createInputFiles(FILES), EGameReading.REPLACE);

      expect(useGameStore.getState().game?.files).toBe(5);
    });

    it("should let go of the handle of the folder that was known before, when its files take the place of everything", async () => {
      await writeGameFolder(createFolderHandle(FILES));
      useGameStore.getState().keepFolder(true);
      await takeGameInput(createInputFiles(FILES), EGameReading.REPLACE);

      expect(useGameStore.getState().hasFolder).toBe(false);
      expect((await readGameFolder())[1]).toBeNull();
    });

    it("should keep the handle when the files are held against what is kept", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await writeGameFolder(createFolderHandle(FILES));
      useGameStore.getState().keepFolder(true);
      await takeGameInput(createInputFiles(OTHER), EGameReading.REFRESH);

      expect(useGameStore.getState().hasFolder).toBe(true);
    });
  });

  describe("a folder that takes a while to go through", () => {
    it("should be said to be read from the moment the user hands it over, with what was wrong with the last one gone", async () => {
      useGameStore.getState().fail(NOTHING_FOUND);

      const dropping = takeGameDrop(createDrop(FILES));

      expect(useGameStore.getState().reading).toEqual({ done: 0, total: 0, path: null });
      expect(useGameStore.getState().failure).toBeNull();

      await dropping;

      expect(useGameStore.getState().reading).toBeNull();
    });

    it("should no longer be said to be read once the browser cannot go through it, which is said", async () => {
      vi.stubGlobal("showDirectoryPicker", async () => Object.assign(createFolderHandle(FILES), {
        entries: () => {
          throw new DOMException("The disk was taken out.", "NotReadableError");
        },
      }));
      await pickGameFolder(EGameReading.REPLACE);

      expect(useGameStore.getState().reading).toBeNull();
      expect(useGameStore.getState().failure).toBe("The folder could not be read. Another program may have it open, or this browser may not read it.");
    });
  });

  describe("a drop", () => {
    it("should read a dropped folder as the first when nothing is known of the game", async () => {
      await takeGameDrop(createDrop(FILES));

      expect(useGameStore.getState().game?.files).toBe(5);
      expect(said()).toEqual(["Your game's files were read. The editor draws with them now."]);
    });

    it("should hold a dropped folder against what is kept, once something is", async () => {
      await takeGameDrop(createDrop(FILES));
      await takeGameDrop(createDrop(OTHER));

      expect(said().at(-1)).toBe("Your game folder was read again. 1 file changed since the last time. The editor draws with it now.");
    });

    it("should read it for what the user is being asked a folder for", async () => {
      const fonts = new Map([...FILES].filter(([path]) => path.includes("fonts")));

      await takeGameDrop(createDrop(FILES));
      useGameStore.getState().ask(EGameReading.REPLACE);
      await takeGameDrop(createDrop(fonts));

      expect(useGameStore.getState().game?.files).toBe(2);
      expect(useGameStore.getState().asking).toBeNull();
    });
  });

  describe("the handle of a dropped folder", () => {
    // A handle as the browser's storage takes a copy of it, which the stand-in for a folder is without what it does.
    const HANDLE = createFolderHandle(MODELS);

    it("should be kept, for the folder to be read again without being dropped again", async () => {
      await takeGameDrop(createDrop(MODELS, "GTA San Andreas", HANDLE));

      expect(useGameStore.getState().hasFolder).toBe(true);
      expect((await readGameFolder())[1]?.name).toBe("GTA San Andreas");
    });

    it("should be let go of when another folder is dropped of which the browser gives none", async () => {
      await takeGameDrop(createDrop(MODELS, "GTA San Andreas", HANDLE));
      useGameStore.getState().ask(EGameReading.REPLACE);
      await takeGameDrop(createDrop(MODELS));

      expect(useGameStore.getState().hasFolder).toBe(false);
    });

    it("should stay that of the game when a folder with a few files more is dropped", async () => {
      await takeGameDrop(createDrop(MODELS, "GTA San Andreas", HANDLE));
      await takeGameDrop(createDrop(new Map([["LD_MOD.txd", FILES.get("models/hud.txd")!]]), "My mod", createFolderHandle(HOLIDAY, "My mod")));

      expect(useGameStore.getState().game?.libraries.map(library => library.name)).toContain("LD_MOD");
      expect((await readGameFolder())[1]?.name).toBe("GTA San Andreas");
    });
  });

  describe("forgetting", () => {
    it("should ask first, and keep the game when the answer is no", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);

      const forgetting = forgetGame();

      expect(useDialogStore.getState().question?.title).toBe("Forget the game's files?");

      useDialogStore.getState().answer(EAnswer.CANCEL);
      await forgetting;

      expect(useGameStore.getState().game).not.toBeNull();
      expect((await readGameIndex())[1]).not.toBeNull();
    });

    it("should take the files out of the browser, and lay text out with the stand-in widths again", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await writeGameFolder(createFolderHandle(FILES));
      useGameStore.getState().keepFolder(true);
      requestTextures(SHEETS);
      await settle();

      const forgetting = forgetGame();

      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await forgetting;

      expect(useGameStore.getState().game).toBeNull();
      expect(useGameStore.getState().data).toBe(APPROXIMATE_FONT_DATA);
      expect(useGameStore.getState().hasFolder).toBe(false);
      expect(TEXTURES.sheets.size).toBe(0);
      expect((await readGameIndex())[1]).toBeNull();
      expect((await readGameFolder())[1]).toBeNull();
      expect(said().at(-1)).toBe("This browser forgot the game's files. The editor draws in outline again.");
    });

    it("should say why when the game could not be forgotten, and keep knowing it", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      TEST_SERVICE.current = { ...TEST_SERVICE.current!, forget: async () => Promise.reject(new Error("The storage of this browser failed.")) };

      const forgetting = forgetGame();

      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await forgetting;

      expect(useGameStore.getState().game).not.toBeNull();
      expect(toasts.at(-1)).toMatchObject({ description: "The game's files could not be forgotten. The storage of this browser failed.", type: "error" });
    });
  });

  describe("following another window", () => {
    it("should take the game the other read, with its widths in force, and let go of what was made of the one before", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      requestTextures(SHEETS);
      await settle();
      expect(TEXTURES.sheets.size).toBe(1);

      await createGameService(() => 7000).read(toListing(OTHER), EGameReading.REPLACE, () => {});
      await followGame();

      expect(useGameStore.getState().game?.readAt).toBe(7000);
      expect(TEXTURES.sheets.size).toBe(0);
      expect(said()).toHaveLength(1);
    });

    it("should forget the game as the other did", async () => {
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await createGameService().forget();
      await followGame();

      expect(useGameStore.getState()).toMatchObject({ game: null, data: APPROXIMATE_FONT_DATA, hasFolder: false });
    });

    it("should go on with files the browser does not keep, and with a folder that is being read here", async () => {
      fake.full = true;
      await readGame(toListing(FILES), EGameReading.REPLACE);
      await followGame();

      expect(useGameStore.getState().game?.files).toBe(5);

      useGameStore.getState().take(null);
      useGameStore.getState().begin();
      await followGame();

      expect(useGameStore.getState().reading).not.toBeNull();
    });
  });
});
