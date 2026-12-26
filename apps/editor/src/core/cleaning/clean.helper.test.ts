import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IGameService, IKeptFile } from "../types/game.type.ts";

import { createDocument, createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { createCustom } from "../../test/custom.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { recordToasts } from "../../test/toasts.ts";
import { CLEANING_DELAY } from "../consts/cleaning.const.ts";
import { GAME_INDEX_KEY } from "../consts/game.const.ts";
import { HUD_LIBRARIES } from "../consts/hud.const.ts";
import { CUSTOMS_STORE, DATABASE_NAME, GAME_STORE, PENDING_STORAGE_PREFIX, PICTURES_STORE, PROJECT_STORAGE_KEY, PROJECTS_STORE, TIES_STORE } from "../consts/storage.const.ts";
import { WINDOW_LOCK } from "../consts/window.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { removeProject } from "../project/manage.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { restoreSession } from "../project/session.helper.ts";
import { closeDatabase, transact } from "../storage/database.helper.ts";
import { writePicture } from "../storage/pictures.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { writeTie } from "../storage/ties.helper.ts";
import { leaveWindows } from "../window/company.helper.ts";
import { cleanSoon, cleanStorage, letModelsGo, letUnusedGo, pauseCleaning, watchLeftovers } from "./clean.helper.ts";
import { surveyStorage } from "./survey.helper.ts";



vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

const PREVIEW = createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW });
const PICTURE = { name: "server.png", type: "image/png", bytes: new Uint8Array(100) };
const TIE = { name: "hud.satd.json", handle: null, modifiedAt: 0, text: "", content: "" };
const FONTS: IKeptFile = { path: "models/fonts.txd", name: "models/fonts.txd", size: 1000, hash: "f" };
const CAR: IKeptFile = { path: "models/gta3.img/infernus.dff", name: "models/gta3.img/infernus.dff", size: 50, hash: "c" };
const CRATE: IKeptFile = { path: "models/gta3.img/crate.dff", name: "models/gta3.img/crate.dff", size: 30, hash: "k" };
const FILES = new Map([[411, CAR], [1500, CRATE]]);

const unused = vi.fn<IGameService["unused"]>();
const drop = vi.fn<IGameService["drop"]>();

let fake: IFakeIndexedDb;
let locks: FakeLocks;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Make a project with a preview of a model and a custom model
 *
 * @param name - What it is called
 * @param model - The number of the model its preview shows
 * @param custom - The number of its custom model
 * @returns The project
 */
function project(name: string, model: number, custom: number): ReturnType<typeof createProject> {
  return createProject(createDocument({ name, textdraws: [{ ...PREVIEW, preview: { ...PREVIEW.preview, model } }] }), { customs: [entry(custom)] });
}

/**
 * @description
 * Make a custom model whose files a project file can name
 *
 * @param model - Its number
 * @returns The custom model
 */
function entry(model: number): ReturnType<typeof createCustom> {
  const digit = String(-model % 10);

  return { ...createCustom(model), shape: { name: "a.dff", size: 5, hash: digit.repeat(64) }, textures: { name: "a.txd", size: 5, hash: `a${digit.repeat(63)}` } };
}

/**
 * @description
 * List what a store of the browser holds
 *
 * @param store - The store
 * @returns The keys, in order
 */
function keys(store: string): Array<unknown> {
  return Array.from(fake.databases.get(DATABASE_NAME)?.get(store)?.keys() ?? []).toSorted();
}

describe("what nothing uses anymore", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    locks = new FakeLocks();
    vi.stubGlobal("indexedDB", fake.factory);
    Object.defineProperty(navigator, "locks", { value: locks, configurable: true });
    ({ toasts, stop } = recordToasts());

    unused.mockImplementation(async models => Array.from(FILES).filter(([model]) => !models.includes(model)).map(([, file]) => file));
    drop.mockImplementation(async () => ({ files: 1, bytes: 1000 }));
    TEST_SERVICE.current = { unused, drop, customs: async () => [], preview: async () => ({ picture: null, lack: null, reasons: [] }) } as unknown as IGameService;

    await writeProject("one", project("Hud", 411, -2001), 2000);
    await writeProject("two", project("Menu", 1500, -2002), 1000);
    await writePicture("one", PICTURE);
    await writePicture("two", PICTURE);
    await writeTie("two", TIE);

    for (const custom of [entry(-2001), entry(-2002)]) {
      await transact(CUSTOMS_STORE, "readwrite", store => store.put(new Uint8Array(5), custom.shape.hash));
      await transact(CUSTOMS_STORE, "readwrite", store => store.put(new Uint8Array(5), custom.textures.hash));
    }

    await transact(GAME_STORE, "readwrite", store => store.put({ version: 1, root: null, readAt: 0, files: [FONTS, CAR, CRATE], archives: [], problems: [] }, GAME_INDEX_KEY));
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
    await restoreSession();
    useGameStore.getState().take(TEST_REPORT);
  });

  afterEach(async () => {
    await keepProject();
    stop();
    leaveWindows();
    closeDatabase();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    Object.defineProperty(navigator, "locks", { value: undefined, configurable: true });
  });

  it("should be nothing while every project has what it uses, and the rest be counted by what it is", async () => {
    const [error, survey] = await surveyStorage();

    expect(error).toBeNull();
    expect(survey).toMatchObject({
      projects: { count: 2 },
      game: { count: 1, bytes: 1000 },
      models: { count: 2, bytes: 80 },
      customs: { count: 4, bytes: 20 },
      pictures: { count: 2, bytes: 200 },
      unused: { models: [], customs: [], pictures: [], ties: [], tally: { count: 0, bytes: 0 } },
    });
    expect(unused).toHaveBeenCalledWith([411, 1500], [...HUD_LIBRARIES]);
  });

  it("should be taken out once its last project is gone, and not what another project uses", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");

    expect(await cleanStorage()).toEqual([null, { count: 4, bytes: 30 + 10 + 100 }]);
    expect(drop).toHaveBeenCalledWith([CRATE.path]);
    expect(keys(CUSTOMS_STORE)).toEqual([entry(-2001).shape.hash, entry(-2001).textures.hash]);
    expect(keys(PICTURES_STORE)).toEqual(["one"]);
    expect(keys(TIES_STORE)).toEqual([]);
    expect(useGameStore.getState().game).toMatchObject({ files: 1, bytes: 1000 });
  });

  it("should stay for as long as a deleted project can be brought back, and go after that", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const removing = removeProject();

    useDialogStore.getState().answer(EAnswer.CONFIRM);
    await removing;
    await cleanStorage();

    expect(keys(CUSTOMS_STORE)).toHaveLength(4);
    expect(drop).not.toHaveBeenCalled();

    toasts.at(-1)?.onClose();
    await vi.advanceTimersByTimeAsync(CLEANING_DELAY + 1);
    vi.useRealTimers();
    await vi.waitFor(() => expect(keys(CUSTOMS_STORE)).toEqual([entry(-2002).shape.hash, entry(-2002).textures.hash]));

    expect(drop).toHaveBeenCalledWith([CAR.path]);
  });

  it("should stay while another window is open, which may still undo to it", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");

    const close = locks.holdElsewhere(WINDOW_LOCK, false, "shared");

    await letUnusedGo();
    expect(toasts.at(-1)?.description).toBe("What no project uses could not be let go of. SATD is open in another window, which may still need it to undo something. Close that one first.");
    expect(keys(CUSTOMS_STORE)).toHaveLength(4);

    close();
    await vi.waitFor(async () => expect((await cleanStorage())[0]).toBeNull());
  });

  it("should be told of nothing while a project cannot be read, which may use any of it", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("two", { id: "two", version: 2 });

    expect((await surveyStorage())[1]?.unused.tally.count).toBe(0);
    expect(await cleanStorage()).toEqual([null, { count: 0, bytes: 0 }]);
    expect(keys(CUSTOMS_STORE)).toHaveLength(4);
  });

  it("should not be looked for while a custom model is being taken in, whose files no project names yet", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");

    const resume = pauseCleaning();

    expect((await cleanStorage())[0]).not.toBeNull();
    expect(keys(CUSTOMS_STORE)).toHaveLength(4);

    resume();

    expect((await cleanStorage())[0]).toBeNull();
  });

  it("should stay when the project is changed while the storage is looked at, which may use some of it by then", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
    unused.mockImplementationOnce(async () => {
      useDocumentStore.getState().change("Model", document => ({ ...document, textdraws: [{ ...PREVIEW, preview: { ...PREVIEW.preview, model: 1500 } }] }));

      return [CRATE];
    });

    expect((await cleanStorage())[0]?.message).toBe("The project was changed meanwhile. Try again.");
    expect(drop).not.toHaveBeenCalled();
    expect(keys(CUSTOMS_STORE)).toHaveLength(4);
  });

  it("should stay when another window opens while the storage is looked at, which may use some of it by then", async () => {
    let close: () => void = () => {};

    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
    unused.mockImplementationOnce(async () => {
      close = locks.holdElsewhere(WINDOW_LOCK, false, "shared");

      return [CRATE];
    });

    expect((await cleanStorage())[0]?.message).toContain("SATD is open in another window");
    expect(drop).not.toHaveBeenCalled();
    expect(keys(CUSTOMS_STORE)).toHaveLength(4);
    close();
  });

  it("should stay while a project a window put aside is not among the others yet, which may use any of it", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
    localStorage.setItem(`${PENDING_STORAGE_PREFIX}two`, "{}");

    expect((await surveyStorage())[1]?.unused.tally.count).toBe(0);
    expect(await cleanStorage()).toEqual([null, { count: 0, bytes: 0 }]);
    expect(keys(CUSTOMS_STORE)).toHaveLength(4);
  });

  it("should be said to be there still when the browser does not let go of it", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
    drop.mockRejectedValueOnce(new Error("no"));
    await letUnusedGo();

    expect(toasts.at(-1)?.description).toBe("What no project uses could not be let go of. The storage of this browser failed.");
  });

  it("should be cleaned up after once for several things that are let go of, and not once the editor is gone", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    cleanSoon();
    cleanSoon();
    watchLeftovers()();
    await vi.advanceTimersByTimeAsync(CLEANING_DELAY * 10);

    expect(unused).not.toHaveBeenCalled();
  });

  it("should be let go of when the user asks, with how much it was, and a project be tried again there was no room for", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
    useProjectStore.getState().report(ESaveStatus.FAILED, EStorageFailure.FULL);
    await letUnusedGo();

    expect(toasts.at(-1)?.description).toBe("Let go of 4 files no project used, 140 bytes.");
  });

  it("should be apart from the models projects show, which go when the user asks for that", async () => {
    await letModelsGo();

    expect(drop).toHaveBeenCalledWith([CAR.path, CRATE.path]);
    expect(toasts.at(-1)?.description).toBe("Let go of 2 files of models, 80 bytes. A model is read from your game folder again when it is next shown.");

    drop.mockRejectedValue(new Error("no"));
    await letModelsGo();

    expect(toasts.at(-1)?.description).toBe("The models could not be let go of. The storage of this browser failed. Try again, or reload SATD.");
  });

  it("should count what the project that is open has now, and not only as it was kept", async () => {
    useCustomStore.getState().put(entry(-2002));
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");

    expect((await surveyStorage())[1]?.unused.customs).toEqual([]);
  });
});
