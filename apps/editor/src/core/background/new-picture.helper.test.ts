import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IPictureRecord } from "../types/picture.type.ts";

import { createTextDraw } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { TEST_SCENES } from "../../test/scenes.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_BACKGROUND, NEW_PICTURE_ID, PICTURE_MAX_BYTES } from "../consts/background.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { StorageError } from "../errors/storage.error.ts";
import { hasUnkeptChanges, keepProject, retryKeeping } from "../project/autosave.helper.ts";
import { duplicateProject } from "../project/manage.helper.ts";
import { startProject } from "../project/session.helper.ts";
import { setNewProjects } from "../setup/choice.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";
import { chooseNewPicture, takeNewPicture } from "./new-picture.helper.ts";
import { dropPicture, hasOwnPicture, showBackground, showOwnPicture, showScene, takePicture } from "./picture.helper.ts";



const [SERVER, OTHER] = ["server.png", "other.png"].map((name): IPictureRecord => ({ name, type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) })) as [IPictureRecord, IPictureRecord];
const OWN = { kind: EBackground.PICTURE, color: 0x3F6B4FFF };

let fake: IFakeIndexedDb;
let picked: File | null;
let asked: Array<IAskedToast>;
let stop: () => void;

vi.mock("../consts/scene.const.ts", async original => ({
  ...await original<typeof import("../consts/scene.const.ts")>(),
  SCENES: (await import("../../test/scenes.ts")).TEST_SCENES,
}));

vi.mock("../file/file.helper.ts", async original => ({
  ...await original<typeof import("../file/file.helper.ts")>(),
  pickFile: async () => picked,
}));

vi.mock("../storage/pictures.helper.ts", async (original) => {
  const real = await original<typeof import("../storage/pictures.helper.ts")>();

  return { ...real, writePicture: vi.fn(real.writePicture) };
});

/**
 * @description
 * Tell what shows behind the project that is on
 *
 * @returns What its picture is called, or nothing while it has none
 */
function readShown(): string | undefined {
  return usePictureStore.getState().picture?.name;
}

/**
 * @description
 * Tell which picture the browser keeps under an id
 *
 * @param id - The id of a project, or that of the picture for new ones
 * @returns What it is called, or nothing where there is none
 */
async function readKept(id: string): Promise<string | undefined> {
  return (await readPicture(id))[1]?.name;
}

/**
 * @description
 * Change the project that is on, which makes it one to keep
 */
function touch(): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
}

describe("the picture of the user's own for new projects", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    picked = null;
    vi.stubGlobal("indexedDB", fake.factory);
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => new Blob([SERVER.bytes]) })));

    // The browser decodes whatever starts as a PNG does, and refuses the rest.
    vi.stubGlobal("createImageBitmap", vi.fn(async (blob: Blob) => {
      if (new Uint8Array(await blob.arrayBuffer())[0] !== 137) {
        throw new DOMException("The source image could not be decoded.", "InvalidStateError");
      }

      return { width: 640, height: 448 };
    }));

    ({ toasts: asked, stop } = recordToasts());
  });

  afterEach(() => {
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  describe("chosen by the user", () => {
    it("should be kept once in the browser, and be what new projects are laid over", async () => {
      const take = vi.fn();

      useSettingsStore.getState().setEditor({ background: { kind: EBackground.WHITE, color: OWN.color } });
      picked = new File([SERVER.bytes], "server.png", { type: "image/png" });
      await chooseNewPicture(take);

      expect(take).toHaveBeenCalledExactlyOnceWith(OWN);
      expect(await readPicture(NEW_PICTURE_ID)).toEqual([null, SERVER]);
      expect(asked).toEqual([]);
    });

    it("should be refused where it is none, or too large, in the words of a project, and where the user gives up nothing is said", async () => {
      const take = vi.fn();

      await chooseNewPicture(take);
      expect(asked).toEqual([]);

      picked = new File([Uint8Array.from([1, 2])], "notes.txt");
      await chooseNewPicture(take);
      picked = new File([SERVER.bytes], "huge.png");
      Object.defineProperty(picked, "size", { value: PICTURE_MAX_BYTES + 1 });
      await chooseNewPicture(take);

      expect(asked.map(toast => toast.description)).toEqual([
        "notes.txt is no picture this browser can show. Try a PNG, a JPEG or a WebP.",
        "huge.png is too large. A picture can have 32 MB at most.",
      ]);
      expect(take).not.toHaveBeenCalled();
      expect(await readKept(NEW_PICTURE_ID)).toBeUndefined();
    });

    it("should not be taken where the browser does not keep it, which is said", async () => {
      const take = vi.fn();

      fake.full = true;
      picked = new File([SERVER.bytes], "server.png", { type: "image/png" });
      await chooseNewPicture(take);

      expect(take).not.toHaveBeenCalled();
      expect(asked[0]?.description).toMatch(/^This browser could not keep the picture for new projects\. The storage of this browser is full\./);
    });

    it("should be there for later where something else was picked while it was read", async () => {
      const take = vi.fn();

      vi.mocked(createImageBitmap).mockImplementationOnce(async () => {
        useSettingsStore.getState().setEditor({ background: { kind: EBackground.WHITE, color: 0xFF } });

        return { width: 640, height: 448, close: () => {} };
      });
      picked = new File([SERVER.bytes], "server.png", { type: "image/png" });
      await chooseNewPicture(take);

      expect(take).not.toHaveBeenCalled();
      expect(await readKept(NEW_PICTURE_ID)).toBe("server.png");
    });

    it("should be the one that was chosen last, however long one before it is read, and none once it is let go of meanwhile", async () => {
      const take = vi.fn();
      const reads: Array<() => void> = [];

      vi.mocked(createImageBitmap).mockImplementation(async () => new Promise((resolve) => {
        reads.push(() => resolve({ width: 640, height: 448, close: () => {} }));
      }));

      const [first, second] = [SERVER, OTHER].map(async ({ bytes, name }) => {
        picked = new File([bytes], name, { type: "image/png" });

        return chooseNewPicture(take);
      });

      await vi.waitFor(() => expect(reads).toHaveLength(2));
      reads[1]?.();
      await second;
      reads[0]?.();
      await first;

      expect(await readKept(NEW_PICTURE_ID)).toBe("other.png");
      expect(take).toHaveBeenCalledOnce();

      picked = new File([SERVER.bytes], "server.png", { type: "image/png" });

      const third = chooseNewPicture(take);

      await vi.waitFor(() => expect(reads).toHaveLength(3));
      await takeNewPicture();
      reads[2]?.();
      await third;

      expect(await readKept(NEW_PICTURE_ID)).toBeUndefined();
      expect(take).toHaveBeenCalledOnce();
    });

    it("should be handed back as it is let go of", async () => {
      await writePicture(NEW_PICTURE_ID, SERVER);

      expect(await takeNewPicture()).toEqual(SERVER);
      expect(await takeNewPicture()).toBeNull();
    });
  });

  describe("behind a new project", () => {
    beforeEach(async () => {
      await writePicture(NEW_PICTURE_ID, SERVER);
      useSettingsStore.getState().setEditor({ background: OWN });
      startProject("one");
      await vi.waitFor(() => expect(readShown()).toBe("server.png"));
    });

    it("should show, with nothing of the project kept", async () => {
      expect(useViewStore.getState().background).toStrictEqual(OWN);
      expect(isUntouched()).toBe(true);
      expect(hasUnkeptChanges()).toBe(false);
      await keepProject("one");

      expect(await readKept("one")).toBeUndefined();
      expect(await hasOwnPicture("one")).toBe(true);
    });

    it("should be its own from the moment the browser keeps it, whatever becomes of the one for new projects", async () => {
      touch();
      await keepProject("one");

      expect(await readPicture("one")).toEqual([null, SERVER]);

      await takeNewPicture();

      expect(await readKept("one")).toBe("server.png");
    });

    it("should be the one it began with where new projects begin with another by the time it is kept", async () => {
      await writePicture(NEW_PICTURE_ID, OTHER);
      touch();
      await keepProject("one");

      expect(await readKept("one")).toBe("server.png");

      startProject("two");
      await vi.waitFor(() => expect(readShown()).toBe("other.png"));
      await goToTab("one");

      expect(readShown()).toBe("server.png");
    });

    it("should be kept with the project that is kept before it arrived, and not only once it is there", async () => {
      vi.mocked(createImageBitmap).mockImplementation(async () => new Promise(() => {}));
      startProject("two");
      touch();
      await keepProject("two");

      expect(readShown()).toBeUndefined();
      expect(await readKept("two")).toBe("server.png");
    });

    it("should be tried again where the browser had no room for it, each time the project is kept and once there is room, and be told of once", async () => {
      fake.full = true;
      touch();
      await keepProject("one");
      fake.full = false;

      // The project fits by now, and its picture does not.
      vi.mocked(writePicture).mockResolvedValueOnce([new StorageError(EStorageFailure.FULL), null]);
      await keepProject("one");

      expect(asked.filter(toast => toast.description.startsWith("This browser could not keep the picture of the project."))).toHaveLength(1);
      expect(await readKept("one")).toBeUndefined();
      expect(await hasOwnPicture("one")).toBe(true);

      retryKeeping();
      await vi.waitFor(async () => expect(await readKept("one")).toBe("server.png"));
      expect(readShown()).toBe("server.png");
    });

    it("should be there to go back to from another picture, and from none", async () => {
      await showScene(TEST_SCENES[0]!);
      expect(readShown()).toBe("Desert");

      await showOwnPicture();
      expect(readShown()).toBe("server.png");

      showBackground(EBackground.WHITE);
      showBackground(EBackground.PICTURE);
      expect(readShown()).toBe("server.png");
      expect(asked).toEqual([]);
    });

    it("should be put back from one that was dropped by a slip", async () => {
      await dropPicture(new File([OTHER.bytes], "other.png", { type: "image/png" }));
      expect(readShown()).toBe("other.png");

      asked.at(-1)?.actionProps?.onClick();
      await vi.waitFor(() => expect(readShown()).toBe("server.png"));
    });

    it("should go along with a copy of the project", async () => {
      await duplicateProject();

      const { id } = useProjectStore.getState();

      expect(id).not.toBe("one");
      expect(await readKept(id)).toBe("server.png");
    });

    it("should be handed back as the project is deleted before the browser had it", async () => {
      expect(await takePicture("one")).toEqual(SERVER);
      expect(await readKept(NEW_PICTURE_ID)).toBe("server.png");
    });

    it("should give way to what is chosen for new ones as it is, and be replaced by another", async () => {
      setNewProjects({ background: { ...OWN, kind: EBackground.CHECKERBOARD } });

      expect(readShown()).toBeUndefined();

      setNewProjects({ background: OWN });
      await vi.waitFor(() => expect(readShown()).toBe("server.png"));
      setNewProjects({ server: EPawnTarget.SAMP });

      expect(readShown()).toBe("server.png");

      await writePicture(NEW_PICTURE_ID, OTHER);
      setNewProjects({ background: { ...OWN } });
      await vi.waitFor(() => expect(readShown()).toBe("other.png"));

      expect(isUntouched()).toBe(true);
    });
  });

  describe("where the browser has none", () => {
    it("should be black, with nothing said, and the project as new as any", async () => {
      useSettingsStore.getState().setEditor({ background: OWN });
      startProject("one");

      await vi.waitFor(() => expect(useViewStore.getState().background).toEqual({ ...OWN, kind: EBackground.BLACK }));

      expect(isUntouched()).toBe(true);
      expect(hasUnkeptChanges()).toBe(false);
      expect(asked).toEqual([]);

      // The server alone is chosen, and nothing lies behind the project that is not there.
      setNewProjects({ server: EPawnTarget.SAMP });

      expect(useViewStore.getState().background).toEqual({ ...OWN, kind: EBackground.BLACK });
      expect(isUntouched()).toBe(true);
    });

    it("should be black for one that was left before that was known, and keep what was done in it", async () => {
      useSettingsStore.getState().setEditor({ background: OWN });
      startProject("one");
      touch();
      useSettingsStore.getState().setEditor({ background: DEFAULT_BACKGROUND });
      startProject("two");
      await keepProject("one");
      await goToTab("one");

      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
    });
  });
});
