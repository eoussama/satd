import type { IAskedToast } from "../../test/toasts.ts";
import type { ICopy } from "../types/copy.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { giveClipboard } from "../../test/clipboard.ts";
import { recordToasts } from "../../test/toasts.ts";
import { copyText, copyTextLater } from "./text.helper.ts";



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

      const copying = copyTextLater(async () => new Promise<ICopy>((resolve) => {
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

      await copyTextLater(async () => ({ text: "one", said: "Copied one" }));

      expect(clipboard.text).toBe("one");

      givePromises(async () => {
        throw new DOMException("Not supported.", "NotSupportedError");
      });
      await copyTextLater(async () => ({ text: "two", said: "Copied two" }));

      expect(clipboard.text).toBe("two");
      expect(toasts.map(toast => toast.description)).toEqual(["Copied one", "Copied two"]);
    });

    it("should say nothing when there is no text, which the user was told of", async () => {
      giveClipboard();
      givePromises(async text => void await text);
      await copyTextLater(async () => null);

      expect(toasts).toEqual([]);
    });
  });
});
