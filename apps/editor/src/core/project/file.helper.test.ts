import type { IAskedToast } from "../../test/toasts.ts";

import { createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createProjectFile, FakeFileHandle } from "../../test/file.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
import { addTextDraw, renameDocument } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { serializeFile } from "./content.helper.ts";
import { saveProjectFile, settleFile } from "./file.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { parseProject } from "./project.helper.ts";
import { isFileBehind, snapshotProject } from "./snapshot.helper.ts";



/**
 * @description
 * What a test reads of the files the editor hands the browser to download
 */
interface IDownloads {

  /**
   * @description
   * What each downloaded file is called, in order
   */
  readonly names: Array<string>;

  /**
   * @description
   * What each downloaded file holds, in order
   */
  readonly blobs: Array<Blob>;
}

let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Take the files the editor hands the browser to download, in place of the browser
 *
 * @returns The names and the contents of the files, as they are downloaded
 */
function recordDownloads(): IDownloads {
  const downloads: IDownloads = { names: [], blobs: [] };

  vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    downloads.blobs.push(blob as Blob);

    return "blob:satd";
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    downloads.names.push(this.download);
  });

  return downloads;
}

/**
 * @description
 * Make what stands in for what a browser gives to write back to a file with
 *
 * @param name - What the file is called
 * @param written - Where what is written to the file is put
 * @param refuse - The error writing to it throws, nothing unless given
 * @returns The handle
 */
function fakeHandle(name: string, written: Array<string>, refuse?: Error): FileSystemFileHandle {
  return {
    kind: "file",
    name,
    createWritable: async () => {
      if (refuse !== undefined) {
        throw refuse;
      }

      return { write: async (text: string) => void written.push(text), close: async () => {} };
    },
  } as unknown as FileSystemFileHandle;
}

/**
 * @description
 * Name the document and add a TextDraw to it, as a project someone worked on has
 */
function work(): void {
  useDocumentStore.getState().change("Rename project", document => renameDocument(document, "Speedometer"));
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
}

describe("the file of the project", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
    work();
  });

  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("saving where the browser only downloads", () => {
    it("should download the project under its name, as a file the editor reads back", async () => {
      const downloads = recordDownloads();

      expect(await saveProjectFile()).toBe(true);
      expect(downloads.names).toEqual(["Speedometer.satd.json"]);
      expect(await downloads.blobs[0]?.text()).toBe(serializeFile(snapshotProject(), useProjectStore.getState().id));
      expect(parseProject(await downloads.blobs[0]?.text() ?? "")[1]).toEqual(snapshotProject());
    });

    it("should be counted as a use of the editor", async () => {
      recordDownloads();
      await saveProjectFile();

      expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("\"uses\":1");
    });

    it("should tie the project to the file, which is then not behind, and say where it was saved", async () => {
      recordDownloads();

      await saveProjectFile();

      expect(useProjectStore.getState().file).toMatchObject({ name: "Speedometer.satd.json", handle: null, mark: readProjectMark(), left: null });
      expect(isFileBehind()).toBe(false);
      expect(toasts.map(toast => toast.description)).toEqual(["Saved to Speedometer.satd.json"]);
    });

    it("should download again under the name of the file the project is tied to, whatever the project is called now", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach(createProjectFile({ name: "hud-v2.satd.json" }));
      useDocumentStore.getState().change("Rename project", document => renameDocument(document, "Renamed"));

      await saveProjectFile();

      expect(downloads.names).toEqual(["hud-v2.satd.json"]);
    });

    it("should download under the name of the project when it is saved anew", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach(createProjectFile({ name: "hud-v2.satd.json" }));

      await saveProjectFile(true);

      expect(downloads.names).toEqual(["Speedometer.satd.json"]);
      expect(useProjectStore.getState().file?.name).toBe("Speedometer.satd.json");
    });

    it("should say so when the file cannot be written, and leave the project tied to what it was tied to", async () => {
      vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
        throw new Error("Out of memory");
      });

      expect(await saveProjectFile()).toBe(false);
      expect(useProjectStore.getState().file).toBeNull();
      expect(toasts).toMatchObject([{ description: "Speedometer.satd.json could not be saved. Out of memory", type: EToastTone.ERROR }]);
    });
  });

  describe("saving where the browser writes back to files", () => {
    it("should ask where to save a project that has no file, and tie it to the file that is picked", async () => {
      const written: Array<string> = [];
      const handle = fakeHandle("elsewhere.satd.json", written);
      const save = vi.fn(async () => handle);

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", save);

      expect(await saveProjectFile()).toBe(true);
      expect(save.mock.calls[0]).toMatchObject([{ suggestedName: "Speedometer.satd.json" }]);
      expect(written).toEqual([serializeFile(snapshotProject(), useProjectStore.getState().id)]);
      expect(useProjectStore.getState().file).toMatchObject({ name: "elsewhere.satd.json", handle });
    });

    it("should write back to the file the project is tied to, and ask nothing", async () => {
      const written: Array<string> = [];
      const handle = fakeHandle("hud.satd.json", written);
      const save = vi.fn();

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", save);
      useProjectStore.getState().attach(createProjectFile({ name: "hud.satd.json", handle }));
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      expect(isFileBehind()).toBe(true);
      expect(await saveProjectFile()).toBe(true);
      expect(save).not.toHaveBeenCalled();
      expect(parseProject(written[0] ?? "")[1]?.document.textdraws).toHaveLength(2);
      expect(isFileBehind()).toBe(false);
    });

    it("should ask where to save when the project is saved anew, though it is tied to a file", async () => {
      const first = fakeHandle("hud.satd.json", []);
      const second = fakeHandle("copy.satd.json", []);
      const save = vi.fn(async () => second);

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", save);
      useProjectStore.getState().attach(createProjectFile({ name: "hud.satd.json", handle: first }));

      await saveProjectFile(true);

      expect(save).toHaveBeenCalledOnce();
      expect(useProjectStore.getState().file).toMatchObject({ name: "copy.satd.json", handle: second });
    });

    it("should save nothing and say nothing when the user gives up", async () => {
      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", vi.fn(async () => Promise.reject(new DOMException("The user aborted a request.", "AbortError"))));

      expect(await saveProjectFile()).toBe(false);
      expect(useProjectStore.getState().file).toBeNull();
      expect(toasts).toEqual([]);
    });

    it("should say so when the browser refuses to write to the file", async () => {
      const handle = fakeHandle("hud.satd.json", [], new DOMException("Permission denied.", "NotAllowedError"));
      const tied = createProjectFile({ name: "hud.satd.json", handle });

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", vi.fn());
      useProjectStore.getState().attach(tied);

      expect(await saveProjectFile()).toBe(false);
      expect(useProjectStore.getState().file).toBe(tied);
      expect(toasts[0]?.description).toBe("hud.satd.json could not be saved. The browser did not let SATD use it.");
    });
  });

  describe("saving over a file something else may have changed", () => {
    /**
     * @description
     * Tie the project to a file the way saving to it does, and change the project so that there is something to save
     *
     * @returns A promise that settles with the file
     */
    async function tie(): Promise<FakeFileHandle> {
      const file = new FakeFileHandle("hud.satd.json");

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", vi.fn(async () => file));
      await saveProjectFile();
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      return file;
    }

    it("should write to a file nothing else touched, and to one that was only touched", async () => {
      const file = await tie();

      expect(await saveProjectFile()).toBe(true);

      file.change(file.text);

      expect(await saveProjectFile()).toBe(true);
      expect(file.writes).toBe(3);
      expect(useDialogStore.getState().question).toBeNull();
    });

    it("should ask before it writes over what something else wrote, and leave the file alone when the answer is to cancel", async () => {
      const file = await tie();

      file.change("theirs");

      const saving = saveProjectFile();

      await vi.waitFor(() => expect(useDialogStore.getState().question).toMatchObject({ title: "Save over hud.satd.json?", confirm: "Save over it", destructive: true, alternative: "Save as a new file" }));
      useDialogStore.getState().answer(EAnswer.CANCEL);

      expect(await saving).toBe(false);
      expect(file.text).toBe("theirs");
      expect(isFileBehind()).toBe(true);
    });

    it("should write over it when that is the answer, and to a file of its own when that is", async () => {
      const file = await tie();
      const other = new FakeFileHandle("hud-2.satd.json");

      file.change("theirs");

      const first = saveProjectFile();

      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.CONFIRM);

      expect(await first).toBe(true);
      expect(parseProject(file.text)[1]?.document.textdraws).toHaveLength(2);

      file.change("theirs");
      vi.stubGlobal("showSaveFilePicker", vi.fn(async () => other));

      const second = saveProjectFile();

      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);

      expect(await second).toBe(true);
      expect(file.text).toBe("theirs");
      expect(other.writes).toBe(1);
      expect(useProjectStore.getState().file?.name).toBe("hud-2.satd.json");
    });

    it("should ask where to save again when the file is no longer where it was", async () => {
      const file = await tie();
      const other = new FakeFileHandle("hud.satd.json");
      const save = vi.fn(async () => other);

      file.refused = new DOMException("A requested file could not be found.", "NotFoundError");
      vi.stubGlobal("showSaveFilePicker", save);

      expect(await saveProjectFile()).toBe(true);
      expect(save).toHaveBeenCalledOnce();
      expect(other.writes).toBe(1);
      expect(toasts.at(-1)?.description).toBe("Saved to hud.satd.json");
    });

    it("should have the browser ask whether it may write, as on a later visit, and offer another file when it may not", async () => {
      const file = await tie();

      file.permission = "prompt";

      expect(await saveProjectFile()).toBe(true);

      file.permission = "prompt";
      file.answer = "denied";

      expect(await saveProjectFile()).toBe(false);
      expect(toasts.at(-1)).toMatchObject({ description: "hud.satd.json was not saved. The browser did not let SATD write to it.", type: EToastTone.ERROR, actionProps: { children: "Save as a new file" } });
      expect(file.writes).toBe(2);
    });
  });

  describe("settling the file before the project is left", () => {
    it("should let a project with no file go, and one whose file has it as it is", async () => {
      expect(await settleFile()).toBe(true);

      useProjectStore.getState().attach(createProjectFile());
      useViewStore.getState().panBy({ x: 30, y: 0 });

      expect(await settleFile()).toBe(true);
      expect(useDialogStore.getState().question).toBeNull();
    });

    it("should ask when the file is behind, and hold the project when the answer is to cancel", async () => {
      useProjectStore.getState().attach(createProjectFile());
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      expect(useDialogStore.getState().question).toMatchObject({ title: "Save the changes to hud.satd.json?", confirm: "Save", destructive: false, alternative: "Don't save" });

      useDialogStore.getState().answer(EAnswer.CANCEL);

      expect(await settling).toBe(false);
    });

    it("should let the project go without saving when that is the answer", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach(createProjectFile());
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);

      expect(await settling).toBe(true);
      expect(downloads.names).toEqual([]);
    });

    it("should not ask again about a file the user chose to leave behind, until the project changes", async () => {
      useProjectStore.getState().attach(createProjectFile());
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);
      await settling;

      expect(isFileBehind()).toBe(true);
      expect(await settleFile()).toBe(true);

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "c", name: "C" })));

      const again = settleFile();

      expect(useDialogStore.getState().question).not.toBeNull();
      useDialogStore.getState().answer(EAnswer.CANCEL);
      expect(await again).toBe(false);
    });

    it("should save the file and let the project go when that is the answer", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach(createProjectFile());
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      useDialogStore.getState().answer(EAnswer.CONFIRM);

      expect(await settling).toBe(true);
      expect(downloads.names).toEqual(["hud.satd.json"]);
      expect(isFileBehind()).toBe(false);
    });

    it("should hold the project when the file was to be saved and could not be", async () => {
      vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
        throw new Error("Out of memory");
      });
      useProjectStore.getState().attach(createProjectFile());
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      useDialogStore.getState().answer(EAnswer.CONFIRM);

      expect(await settling).toBe(false);
    });

    it("should let the project go without asking when the settings have the editor not ask", async () => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });
      useProjectStore.getState().attach(createProjectFile());
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      expect(await settleFile()).toBe(true);
      expect(useDialogStore.getState().question).toBeNull();
    });
  });
});
