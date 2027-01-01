import type { IAskedToast } from "../../test/toasts.ts";
import type { ICopy } from "../types/copy.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { giveClipboard } from "../../test/clipboard.ts";
import { recordToasts } from "../../test/toasts.ts";
import { copyMade, copyText } from "./text.helper.ts";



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

  it("should offer a button that copies it when the browser refused the moment, as Safari does once the click is over", async () => {
    const clipboard = giveClipboard();

    clipboard.allows = false;
    await copyText("new Text:a;", "Copied the code");

    expect(clipboard.text).toBe("");
    expect(toasts.map(toast => [toast.type, toast.actionProps?.children])).toEqual([["error", "Copy"]]);

    clipboard.allows = true;
    toasts[0]?.actionProps?.onClick();
    // Safari allows it in the press alone, so the text is handed over before anything is waited for.
    expect(clipboard.text).toBe("new Text:a;");
    await vi.waitFor(() => expect(toasts.at(-1)?.description).toBe("Copied the code"));
  });

  it("should say what is left to do when the browser lets nobody write to the clipboard", async () => {
    const clipboard = giveClipboard();

    clipboard.allows = false;
    await copyText("new Text:a;", "Copied the code");
    toasts[0]?.actionProps?.onClick();
    await vi.waitFor(() => expect(toasts).toHaveLength(2));

    expect(toasts[1]?.description).toContain("by hand");
    expect(toasts[1]?.actionProps).toBeUndefined();
  });

  it("should write one that can be made at once in the click itself, with nothing promised", async () => {
    const clipboard = giveClipboard();
    const promise = vi.fn();

    vi.stubGlobal("ClipboardItem", promise);

    const copying = copyMade(() => ({ text: "the guide", said: "Copied the guide" }));

    expect(clipboard.text).toBe("the guide");
    await copying;

    expect(promise).not.toHaveBeenCalled();
    expect(toasts.map(toast => toast.description)).toEqual(["Copied the guide"]);
  });

  it("should tell whoever asked for it that the clipboard has it, and not before, also where it took the button of the message", async () => {
    const clipboard = giveClipboard();
    const onCopied = vi.fn();

    clipboard.allows = false;
    await copyMade(() => ({ text: "the code", said: "Copied the code", onCopied }));

    expect(onCopied).not.toHaveBeenCalled();

    clipboard.allows = true;
    toasts[0]?.actionProps?.onClick();
    await vi.waitFor(() => expect(onCopied).toHaveBeenCalledOnce());
  });

  it("should say nothing when there is none to be made, which the user was told of", async () => {
    giveClipboard();
    await copyMade(() => null);

    expect(toasts).toEqual([]);
  });

  describe("that is still to be made", () => {
    /**
     * @description
     * Give the test environment a browser that can be promised a text
     *
     * @param write - What it does with what it is asked to write
     */
    function givePromises(write: (text: Promise<Blob>) => Promise<void>): void {
      class Item {
        readonly items: Readonly<Record<string, Promise<Blob>>>;

        constructor(items: Readonly<Record<string, Promise<Blob>>>) {
          this.items = items;
        }
      }

      vi.stubGlobal("ClipboardItem", Item);
      Object.assign(navigator.clipboard, { write: async ([item]: ReadonlyArray<Item>) => write(item!.items["text/plain"]!) });
    }

    it("should ask the browser in the click itself, before the text is there, as Safari wants it", async () => {
      const clipboard = giveClipboard();
      let asked = false;
      let give: (copy: ICopy) => void = () => {};

      givePromises(async (text) => {
        asked = true;
        clipboard.text = await (await text).text();
      });

      const copying = copyMade(async () => new Promise<ICopy>((resolve) => {
        give = resolve;
      }));

      expect(asked).toBe(true);
      expect(clipboard.text).toBe("");

      give({ text: "the guide", said: "Copied the guide" });
      await copying;

      expect(clipboard.text).toBe("the guide");
      expect(toasts.map(toast => toast.description)).toEqual(["Copied the guide"]);
    });

    it("should give the text to a browser that cannot be promised one, or refuses to be, once it is there", async () => {
      const clipboard = giveClipboard();

      await copyMade(async () => ({ text: "one", said: "Copied one" }));

      expect(clipboard.text).toBe("one");

      givePromises(async () => {
        throw new DOMException("Not supported.", "NotSupportedError");
      });
      await copyMade(async () => ({ text: "two", said: "Copied two" }));

      expect(clipboard.text).toBe("two");
      expect(toasts.map(toast => toast.description)).toEqual(["Copied one", "Copied two"]);
    });

    it("should say nothing when there is no text, which the user was told of", async () => {
      giveClipboard();
      givePromises(async text => void await text);
      await copyMade(async () => null);

      expect(toasts).toEqual([]);
    });
  });
});
