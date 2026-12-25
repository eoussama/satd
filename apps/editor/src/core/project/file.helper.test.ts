import type { IAskedToast } from "../../test/toasts.ts";

import { createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { addTextDraw, renameDocument } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { saveProjectFile, settleFile } from "./file.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { parseProject, serializeProject } from "./project.helper.ts";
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
  useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer"));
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
      expect(await downloads.blobs[0]?.text()).toBe(serializeProject(snapshotProject()));
      expect(parseProject(await downloads.blobs[0]?.text() ?? "")[1]).toEqual(snapshotProject());
    });

    it("should tie the project to the file, which is then not behind, and say where it was saved", async () => {
      recordDownloads();

      await saveProjectFile();

      expect(useProjectStore.getState().file).toEqual({ name: "Speedometer.satd.json", handle: null, mark: readProjectMark() });
      expect(isFileBehind()).toBe(false);
      expect(toasts.map(toast => toast.description)).toEqual(["Saved to Speedometer.satd.json"]);
    });

    it("should download again under the name of the file the project is tied to, whatever the project is called now", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach({ name: "hud-v2.satd.json", handle: null, mark: readProjectMark() });
      useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Renamed"));

      await saveProjectFile();

      expect(downloads.names).toEqual(["hud-v2.satd.json"]);
    });

    it("should download under the name of the project when it is saved anew", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach({ name: "hud-v2.satd.json", handle: null, mark: readProjectMark() });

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
      expect(written).toEqual([serializeProject(snapshotProject())]);
      expect(useProjectStore.getState().file).toMatchObject({ name: "elsewhere.satd.json", handle });
    });

    it("should write back to the file the project is tied to, and ask nothing", async () => {
      const written: Array<string> = [];
      const handle = fakeHandle("hud.satd.json", written);
      const save = vi.fn();

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", save);
      useProjectStore.getState().attach({ name: "hud.satd.json", handle, mark: readProjectMark() });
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
      useProjectStore.getState().attach({ name: "hud.satd.json", handle: first, mark: readProjectMark() });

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
      const tied = { name: "hud.satd.json", handle, mark: readProjectMark() };

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", vi.fn());
      useProjectStore.getState().attach(tied);

      expect(await saveProjectFile()).toBe(false);
      expect(useProjectStore.getState().file).toBe(tied);
      expect(toasts[0]?.description).toBe("hud.satd.json could not be saved. Permission denied.");
    });
  });

  describe("settling the file before the project is left", () => {
    it("should let a project with no file go, and one whose file has it as it is", async () => {
      expect(await settleFile()).toBe(true);

      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useViewStore.getState().panBy({ x: 30, y: 0 });

      expect(await settleFile()).toBe(true);
      expect(useDialogStore.getState().question).toBeNull();
    });

    it("should ask when the file is behind, and hold the project when the answer is to cancel", async () => {
      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      expect(useDialogStore.getState().question).toMatchObject({ title: "Save the changes to hud.satd.json?", confirm: "Save", destructive: false, alternative: "Don't save" });

      useDialogStore.getState().answer(EAnswer.CANCEL);

      expect(await settling).toBe(false);
    });

    it("should let the project go without saving when that is the answer", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);

      expect(await settling).toBe(true);
      expect(downloads.names).toEqual([]);
    });

    it("should save the file and let the project go when that is the answer", async () => {
      const downloads = recordDownloads();

      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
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
      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      const settling = settleFile();

      useDialogStore.getState().answer(EAnswer.CONFIRM);

      expect(await settling).toBe(false);
    });

    it("should let the project go without asking when the settings have the editor not ask", async () => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });
      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));

      expect(await settleFile()).toBe(true);
      expect(useDialogStore.getState().question).toBeNull();
    });
  });
});
