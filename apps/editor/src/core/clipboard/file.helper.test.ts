import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { recordToasts } from "../../test/toasts.ts";
import { copyFile } from "./file.helper.ts";



let toasts: Array<IAskedToast>;
let stop: () => void;

describe("copying a file", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
    vi.stubGlobal("ClipboardItem", class {
      readonly items: Record<string, Blob>;

      public constructor(items: Record<string, Blob>) {
        this.items = items;
      }
    });
  });

  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
  });

  it("should put it on the clipboard as what it holds, and say what was copied", async () => {
    const write = vi.fn(async () => {});
    const file = new Blob(["x"], { type: "image/png" });

    vi.stubGlobal("navigator", { clipboard: { write } });
    await copyFile(file, "Copied the picture");

    expect(write).toHaveBeenCalledExactlyOnceWith([{ items: { "image/png": file } }]);
    expect(toasts.map(toast => [toast.description, toast.type])).toEqual([["Copied the picture", "info"]]);
  });

  it("should say what is left to do when the browser does not let the editor write to the clipboard, or has no such thing", async () => {
    vi.stubGlobal("navigator", { clipboard: { write: async () => Promise.reject(new DOMException("Denied", "NotAllowedError")) } });
    await copyFile(new Blob(["x"], { type: "image/png" }), "Copied the picture");
    vi.stubGlobal("ClipboardItem", undefined);
    await copyFile(new Blob(["x"], { type: "image/png" }), "Copied the picture");

    expect(toasts.map(toast => toast.type)).toEqual(["error", "error"]);
    expect(toasts[0]?.description).toContain("downloaded");
  });
});
