import { afterEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { addSprite } from "../../test/pointer.ts";
import { copyCommand } from "./copy.command.ts";



describe("the copy command", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be available while something is selected", () => {
    addSprite("a", 100, 100);

    expect(copyCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(copyCommand.isAvailable()).toBe(true);
  });

  it("should put what is selected on the clipboard", async () => {
    const clipboard = giveClipboard();

    addSprite("a", 100, 100);
    useDocumentStore.getState().select(["a"]);
    copyCommand.run();

    await vi.waitFor(() => expect(clipboard.text).toContain("hud:radardisc"));

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
  });
});
