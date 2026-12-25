import { afterEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { addSprite } from "../../test/pointer.ts";
import { cutCommand } from "./cut.command.ts";



describe("the cut command", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be available while something is selected", () => {
    addSprite("a", 100, 100);

    expect(cutCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(cutCommand.isAvailable()).toBe(true);
  });

  it("should put what is selected on the clipboard, and take it out of the document", async () => {
    const clipboard = giveClipboard();

    addSprite("a", 100, 100);
    useDocumentStore.getState().select(["a"]);
    cutCommand.run();

    await vi.waitFor(() => expect(clipboard.text).toContain("hud:radardisc"));

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(0);
  });
});
