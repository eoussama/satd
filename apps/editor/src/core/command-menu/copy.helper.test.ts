import { createDocument } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { keepPalettes, makePalette, regild, SHOP } from "../../test/palettes.ts";
import { listCopyItems } from "./copy.helper.ts";



describe("copying a palette from the command menu", () => {
  beforeEach(() => {
    vi.stubGlobal("ClipboardItem", undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be there for each palette of the project, as that has it, and for the others of the browser", async () => {
    const clipboard = giveClipboard();

    expect(listCopyItems()).toEqual([]);

    keepPalettes(SHOP, makePalette("bank", { vault: 5 }, "Bank"));
    useDocumentStore.getState().open(createDocument({ name: "Shop", palettes: [regild(5)] }));

    const items = listCopyItems();

    expect(items.map(({ place, title }) => [title, place])).toEqual([["Copy Los Santos as text", "Palettes"], ["Copy Bank as text", "Palettes"]]);

    void items[0]?.run?.();

    await vi.waitFor(() => expect(clipboard.text).toContain("$gold: #00000005;"));
  });
});
