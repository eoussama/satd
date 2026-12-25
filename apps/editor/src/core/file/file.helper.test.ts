import type { TNullable } from "@eoussama/core";

import { afterEach, describe, expect, it, vi } from "vitest";

import { FakeFileHandle } from "../../test/file.ts";
import { PROJECT_FILE, SETTINGS_FILE } from "../consts/file.const.ts";
import { canWriteFile, downloadFile, hasFilePickers, openFile, readDroppedFile, readFile, saveFile, toFileName } from "./file.helper.ts";



/**
 * @description
 * When a file was changed, whenever that was
 */
const ANY_TIME: unknown = expect.any(Number);

/**
 * @description
 * What stands in for what a browser gives to write back to a file with: it remembers what was written to it
 */
interface IFakeHandle {

  /**
   * @description
   * The handle, as the editor sees it
   */
  readonly handle: FileSystemFileHandle;

  /**
   * @description
   * Everything written to the file, each time it was written whole
   */
  readonly written: Array<string>;
}

/**
 * @description
 * Make what stands in for the handle of a file
 *
 * @param name - What the file is called
 * @param text - What the file holds
 * @param refuse - The error writing to it throws, or null when it can be written to
 * @returns The handle, and what was written to it
 */
function fakeHandle(name: string, text: string = "", refuse: TNullable<Error> = null): IFakeHandle {
  const written: Array<string> = [];
  const handle = {
    kind: "file",
    name,
    getFile: async () => new File([text], name),
    createWritable: async () => {
      if (refuse !== null) {
        throw refuse;
      }

      let pending = "";

      return {
        write: async (data: string) => {
          pending += data;
        },
        close: async () => {
          written.push(pending);
        },
      };
    },
  };

  return { handle: handle as unknown as FileSystemFileHandle, written };
}

/**
 * @description
 * Give the window the two pickers of the File System Access API
 *
 * @param open - What the picker that opens does
 * @param save - What the picker that saves does
 */
function stubPickers(open: Window["showOpenFilePicker"], save: Window["showSaveFilePicker"]): void {
  vi.stubGlobal("showOpenFilePicker", open);
  vi.stubGlobal("showSaveFilePicker", save);
}

/**
 * @description
 * Make what was dragged onto the window, as a drop tells of it
 *
 * @param file - The file that was dragged, or null when what was dragged is no file
 * @param handle - What the browser gives to write back to it, nothing unless given
 * @returns What was dragged
 */
function transfer(file: TNullable<File>, handle?: () => Promise<FileSystemHandle | null>): DataTransfer {
  const items = file === null
    ? [{ kind: "string", getAsFile: () => null }]
    : [{ kind: "file", getAsFile: () => file, getAsFileSystemHandle: handle }];

  return { items, files: file === null ? [] : [file] } as unknown as DataTransfer;
}

describe("the files of the editor", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe("the name of a file", () => {
    it("should be what it is named after, with the extension of its kind", () => {
      expect(toFileName("Speedometer", PROJECT_FILE)).toBe("Speedometer.satd.json");
      expect(toFileName("satd-settings", SETTINGS_FILE)).toBe("satd-settings.json");
    });

    it("should not have the extension twice", () => {
      expect(toFileName("Speedometer.satd.json", PROJECT_FILE)).toBe("Speedometer.satd.json");
      expect(toFileName("satd-settings.json", SETTINGS_FILE)).toBe("satd-settings.json");
    });

    it("should replace what no file name can hold", () => {
      expect(toFileName("HUD: speed/fuel?", PROJECT_FILE)).toBe("HUD- speed-fuel-.satd.json");
      expect(toFileName("a\\b|c*d\"e<f>g", PROJECT_FILE)).toBe("a-b-c-d-e-f-g.satd.json");
      expect(toFileName("line\nbreak\ttab", PROJECT_FILE)).toBe("line-break-tab.satd.json");
    });

    it("should tidy the spaces and the dots around a name", () => {
      expect(toFileName("  My   HUD  ", PROJECT_FILE)).toBe("My HUD.satd.json");
      expect(toFileName("..hidden.", PROJECT_FILE)).toBe("hidden.satd.json");
    });

    it("should be called Untitled when nothing of the name is left", () => {
      expect(toFileName("", PROJECT_FILE)).toBe("Untitled.satd.json");
      expect(toFileName("   ", PROJECT_FILE)).toBe("Untitled.satd.json");
      expect(toFileName("...", PROJECT_FILE)).toBe("Untitled.satd.json");
    });
  });

  describe("what the browser can do", () => {
    it("should have the pickers only where the browser has both", () => {
      expect(hasFilePickers()).toBe(false);

      vi.stubGlobal("showOpenFilePicker", vi.fn());

      expect(hasFilePickers()).toBe(false);

      vi.stubGlobal("showSaveFilePicker", vi.fn());

      expect(hasFilePickers()).toBe(true);
    });
  });

  describe("opening a file with the picker", () => {
    it("should read the file that is picked, and keep what writes back to it", async () => {
      const { handle } = fakeHandle("hud.satd.json", "{\"version\":1}");
      const open = vi.fn(async () => [handle]);

      stubPickers(open, vi.fn());

      expect(await openFile(PROJECT_FILE)).toEqual([null, { name: "hud.satd.json", text: "{\"version\":1}", modifiedAt: ANY_TIME, handle }]);
      expect(open).toHaveBeenCalledExactlyOnceWith({ types: [{ description: "SATD project", accept: { "application/json": [".json"] } }], suggestedName: undefined });
    });

    it("should open nothing, and fail at nothing, when the user gives up", async () => {
      stubPickers(vi.fn(async () => Promise.reject(new DOMException("The user aborted a request.", "AbortError"))), vi.fn());

      expect(await openFile(PROJECT_FILE)).toEqual([null, null]);
    });

    it("should tell the error that kept the file from being read", async () => {
      const refused = new DOMException("Not allowed.", "NotAllowedError");

      stubPickers(vi.fn(async () => Promise.reject(refused)), vi.fn());

      expect(await openFile(PROJECT_FILE)).toEqual([refused, null]);
    });
  });

  describe("opening a file without the picker", () => {
    /**
     * @description
     * Have every file input answer as the user would once it is clicked
     *
     * @param answer - Does what the user does to the input
     * @returns The inputs that were clicked
     */
    function onPick(answer: (input: HTMLInputElement) => void): Array<HTMLInputElement> {
      const clicked: Array<HTMLInputElement> = [];

      vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
        clicked.push(this);
        answer(this);
      });

      return clicked;
    }

    it("should ask through a file input, and read the file that is picked without a way back to it", async () => {
      const file = new File(["{\"version\":1}"], "hud.satd.json");
      const clicked = onPick((input) => {
        Object.defineProperty(input, "files", { value: [file] });
        input.dispatchEvent(new Event("change"));
      });

      expect(await openFile(PROJECT_FILE)).toEqual([null, { name: "hud.satd.json", text: "{\"version\":1}", modifiedAt: ANY_TIME, handle: null }]);
      expect(clicked).toHaveLength(1);
      expect(clicked[0]?.type).toBe("file");
      expect(clicked[0]?.accept).toBe(".satd.json,application/json");
    });

    it("should open nothing when the user gives up", async () => {
      onPick(input => input.dispatchEvent(new Event("cancel")));

      expect(await openFile(PROJECT_FILE)).toEqual([null, null]);
    });
  });

  describe("a file dropped on the window", () => {
    it("should read the file, with what writes back to it where the browser gives it", async () => {
      const { handle } = fakeHandle("hud.satd.json");
      const file = new File(["{}"], "hud.satd.json");

      expect(await readDroppedFile(transfer(file, async () => handle))).toEqual([null, { name: "hud.satd.json", text: "{}", modifiedAt: ANY_TIME, handle }]);
    });

    it("should read the file alone where the browser gives no way back to it", async () => {
      const file = new File(["{}"], "hud.satd.json");

      expect(await readDroppedFile(transfer(file))).toEqual([null, { name: "hud.satd.json", text: "{}", modifiedAt: ANY_TIME, handle: null }]);
      expect(await readDroppedFile(transfer(file, async () => Promise.reject(new Error("No handle"))))).toEqual([null, { name: "hud.satd.json", text: "{}", modifiedAt: ANY_TIME, handle: null }]);
    });

    it("should take no folder for a way back to a file", async () => {
      const file = new File(["{}"], "hud.satd.json");
      const folder = { kind: "directory", name: "huds" } as unknown as FileSystemHandle;

      expect((await readDroppedFile(transfer(file, async () => folder)))[1]?.handle).toBeNull();
    });

    it("should read nothing when what was dropped is no file", async () => {
      expect(await readDroppedFile(transfer(null))).toEqual([null, null]);
    });
  });

  describe("a file the installed editor is launched with", () => {
    it("should read the file, with what writes back to it", async () => {
      const { handle } = fakeHandle("hud.satd.json", "{\"version\":1}");

      expect(await readFile(handle)).toEqual([null, { name: "hud.satd.json", text: "{\"version\":1}", modifiedAt: ANY_TIME, handle }]);
    });

    it("should read nothing of what is no file", async () => {
      expect(await readFile({ kind: "directory", name: "huds" } as unknown as FileSystemHandle)).toEqual([null, null]);
    });

    it("should say why a file could not be read", async () => {
      const gone = { kind: "file", name: "hud.satd.json", getFile: async () => Promise.reject(new Error("The file is gone")) } as unknown as FileSystemHandle;
      const [error, file] = await readFile(gone);

      expect(error?.message).toBe("The file is gone");
      expect(file).toBeNull();
    });
  });

  describe("writing to a file again", () => {
    it("should be allowed without asking where the browser knows the answer, and where it knows of no asking", async () => {
      const file = new FakeFileHandle("hud.satd.json");
      const ask = vi.spyOn(file, "requestPermission");

      expect(await canWriteFile(file.asHandle())).toBe(true);
      expect(await canWriteFile(fakeHandle("hud.satd.json").handle)).toBe(true);
      expect(ask).not.toHaveBeenCalled();
    });

    it("should have the browser ask when it does not know, and take a refusal or a failure for a no", async () => {
      const file = new FakeFileHandle("hud.satd.json");

      file.permission = "prompt";
      expect(await canWriteFile(file.asHandle())).toBe(true);

      file.permission = "prompt";
      file.answer = "denied";
      expect(await canWriteFile(file.asHandle())).toBe(false);

      vi.spyOn(file, "queryPermission").mockRejectedValue(new Error("no"));
      expect(await canWriteFile(file.asHandle())).toBe(false);
    });
  });

  describe("saving a file", () => {
    it("should write back to the file it has the way to, and ask nothing", async () => {
      const { handle, written } = fakeHandle("hud.satd.json");
      const save = vi.fn();

      stubPickers(vi.fn(), save);

      expect(await saveFile(PROJECT_FILE, "Renamed.satd.json", "{\"a\":1}", handle)).toEqual([null, { name: "hud.satd.json", modifiedAt: ANY_TIME, handle }]);
      expect(written).toEqual(["{\"a\":1}"]);
      expect(save).not.toHaveBeenCalled();
    });

    it("should ask where to save when it has no way back to a file, and propose the name", async () => {
      const { handle, written } = fakeHandle("elsewhere.satd.json");
      const save = vi.fn(async () => handle);

      stubPickers(vi.fn(), save);

      expect(await saveFile(PROJECT_FILE, "hud.satd.json", "{}", null)).toEqual([null, { name: "elsewhere.satd.json", modifiedAt: ANY_TIME, handle }]);
      expect(save).toHaveBeenCalledExactlyOnceWith({ types: [{ description: "SATD project", accept: { "application/json": [".json"] } }], suggestedName: "hud.satd.json" });
      expect(written).toEqual(["{}"]);
    });

    it("should save nothing, and fail at nothing, when the user gives up", async () => {
      stubPickers(vi.fn(), vi.fn(async () => Promise.reject(new DOMException("The user aborted a request.", "AbortError"))));

      expect(await saveFile(PROJECT_FILE, "hud.satd.json", "{}", null)).toEqual([null, null]);
    });

    it("should tell the error that kept the file from being written", async () => {
      const refused = new DOMException("Not allowed.", "NotAllowedError");
      const { handle } = fakeHandle("hud.satd.json", "", refused);

      stubPickers(vi.fn(), vi.fn());

      expect(await saveFile(PROJECT_FILE, "hud.satd.json", "{}", handle)).toEqual([refused, null]);
    });

    it("should download the file where the browser has no picker", async () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");

      expect(await saveFile(PROJECT_FILE, "hud.satd.json", "{\"a\":1}", null)).toEqual([null, { name: "hud.satd.json", modifiedAt: ANY_TIME, handle: null }]);
      expect(click).toHaveBeenCalledOnce();
      expect(await (create.mock.calls[0]?.[0] as Blob).text()).toBe("{\"a\":1}");
    });
  });

  describe("downloading a file", () => {
    it("should hand what the file holds to the browser under its name and as its kind, and let go of it a while later", async () => {
      vi.useFakeTimers();

      const links: Array<HTMLAnchorElement> = [];
      const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

      const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");

      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        links.push(this);
      });

      downloadFile(SETTINGS_FILE, "satd-settings.json", "{}");

      const [blob] = create.mock.calls[0] ?? [];

      expect(links.map(link => [link.download, link.href])).toEqual([["satd-settings.json", "blob:satd"]]);
      expect((blob as Blob).type).toBe("application/json");
      expect(await (blob as Blob).text()).toBe("{}");
      expect(revoke).not.toHaveBeenCalled();

      vi.advanceTimersByTime(60_000);

      expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:satd");
    });
  });
});
