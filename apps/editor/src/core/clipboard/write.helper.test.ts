import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { giveClipboard } from "../../test/clipboard.ts";
import { writeClipboard, writeSelected } from "./write.helper.ts";



let copied: string;

/**
 * @description
 * Have the test environment copy what is selected as a browser does: it asks the page what is copied, once something is selected
 *
 * @param allows - Whether it lets the page
 * @returns What it was asked to do
 */
function giveCopying(allows: boolean = true): ReturnType<typeof vi.fn> {
  const execCommand = vi.fn(() => {
    if (!allows || document.getSelection()?.isCollapsed !== false) {
      return false;
    }

    const event = Object.assign(new Event("copy", { bubbles: true, cancelable: true }), { clipboardData: { setData: (_: string, text: string) => void (copied = text) } });

    document.activeElement?.dispatchEvent(event);

    return true;
  });

  Object.assign(document, { execCommand });

  return execCommand;
}

describe("writing to the clipboard", () => {
  beforeEach(() => {
    copied = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
    Reflect.deleteProperty(document, "execCommand");
  });

  describe("as what is selected goes there", () => {
    it("should hand the text over, and tell nobody else of it", () => {
      const heard = vi.fn();

      giveCopying();
      document.body.addEventListener("copy", heard);

      expect(writeSelected("new Text:a;")).toBe(true);
      expect(copied).toBe("new Text:a;");
      expect(heard).not.toHaveBeenCalled();

      document.body.removeEventListener("copy", heard);
    });

    it("should leave nothing behind: the focus, the caret and what was selected are as they were", () => {
      giveCopying();
      document.body.innerHTML = "<p>Some words</p><input value='shop_buy'>";

      const input = document.querySelector("input");
      const words = document.createRange();

      words.selectNodeContents(document.querySelector("p")!);
      document.getSelection()?.addRange(words);
      input?.focus();
      input?.setSelectionRange(2, 5);

      expect(writeSelected("text")).toBe(true);

      expect(document.body.innerHTML).toBe("<p>Some words</p><input value=\"shop_buy\">");
      expect(document.activeElement).toBe(input);
      expect([input?.selectionStart, input?.selectionEnd]).toEqual([2, 5]);
    });

    it("should say so where the browser does not let the page, or has no way to", () => {
      expect(writeSelected("text")).toBe(false);

      giveCopying(false);

      expect(writeSelected("text")).toBe(false);
      expect(document.body.childElementCount).toBe(0);
    });
  });

  it("should ask the clipboard, and nothing else, where there is one that takes it", async () => {
    const clipboard = giveClipboard();
    const execCommand = giveCopying();

    expect(await writeClipboard("text")).toBeNull();
    expect(clipboard.text).toBe("text");
    expect(execCommand).not.toHaveBeenCalled();
  });

  it("should write it in the very press on a page that has no clipboard, as one that did not come over https", async () => {
    vi.stubGlobal("navigator", {});
    giveCopying();

    const writing = writeClipboard("text");

    expect(copied).toBe("text");
    expect(await writing).toBeNull();
  });

  it("should write it the other way where the clipboard refuses, and first of all once it did", async () => {
    const clipboard = giveClipboard();

    clipboard.allows = false;
    giveCopying();

    expect(await writeClipboard("one")).toBeNull();
    expect(copied).toBe("one");

    const writing = writeClipboard("two", true);

    expect(copied).toBe("two");
    expect(await writing).toBeNull();
  });

  it("should give the error where neither way is open", async () => {
    const clipboard = giveClipboard();

    clipboard.allows = false;
    giveCopying(false);

    expect((await writeClipboard("text"))?.name).toBe("NotAllowedError");

    vi.stubGlobal("navigator", {});

    expect(await writeClipboard("text")).toBeInstanceOf(Error);
  });
});
