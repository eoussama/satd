import type { ITestClipboard } from "../../test/clipboard.ts";
import type { IToastRecording } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { giveClipboard } from "../../test/clipboard.ts";
import { makePalette, SHOP } from "../../test/palettes.ts";
import { recordToasts } from "../../test/toasts.ts";
import { ENGINE_PART } from "../consts/part.const.ts";
import { copyPalette } from "./copy.helper.ts";



describe("a palette that is copied as text", () => {
  let clipboard: ITestClipboard;
  let toasts: IToastRecording;

  beforeEach(() => {
    clipboard = giveClipboard();
    toasts = recordToasts();
  });

  afterEach(() => {
    toasts.stop();
    vi.unstubAllGlobals();
  });

  it("should be its block, as it stands in the text of a document, whether what writes it is loaded or not", async () => {
    const block = "@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n";

    await copyPalette(SHOP);

    expect(clipboard.text).toBe(block);
    expect(ENGINE_PART.get()).not.toBeNull();

    clipboard.text = "";
    await copyPalette(SHOP);

    expect(clipboard.text).toBe(block);
    expect(toasts.toasts.at(-1)?.description).toBe("Copied Los Santos as text. Pasted in SATD, it is among the palettes there.");
  });

  it("should be one with nothing in it for a palette that has no color", async () => {
    await copyPalette(makePalette("bank", {}, "Bank"));

    expect(clipboard.text).toBe("@palette Bank {\n}\n");
  });
});
