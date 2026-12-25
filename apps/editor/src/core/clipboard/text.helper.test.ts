import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { giveClipboard } from "../../test/clipboard.ts";
import { recordToasts } from "../../test/toasts.ts";
import { copyText } from "./text.helper.ts";



let toasts: Array<IAskedToast>;
let stop: () => void;

describe("copying a text", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
  });

  it("should put it on the clipboard, and say what was copied", async () => {
    const clipboard = giveClipboard();

    await copyText("new Text:a;", "Copied the code");

    expect(clipboard.text).toBe("new Text:a;");
    expect(toasts.map(toast => [toast.description, toast.type])).toEqual([["Copied the code", "info"]]);
  });

  it("should say what is left to do when the browser does not let the editor write to the clipboard", async () => {
    const clipboard = giveClipboard();

    clipboard.allows = false;
    await copyText("new Text:a;", "Copied the code");

    expect(clipboard.text).toBe("");
    expect(toasts.map(toast => toast.type)).toEqual(["error"]);
    expect(toasts[0]?.description).toContain("by hand");
  });
});
