import type { IGameService } from "../core/types/game.type.ts";

import { createTextDraw, EFont } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { addTextDraw } from "../core/document/document.helper.ts";
import { resetPreviews } from "../core/preview/previews.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useGameStore } from "../state/game.state.ts";
import { TEST_REPORT } from "../test/report.ts";
import { TEST_SERVICE } from "../test/service.ts";
import { usePreviews } from "./previews.hook.ts";



vi.mock("../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../test/service.ts")).getTestService }));

const preview = vi.fn<IGameService["preview"]>(async () => ({ picture: null, lack: null, reasons: [] }));

/**
 * @description
 * Add a model preview to the document
 */
function add(): void {
  act(() => useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, textSize: { x: 64, y: 64 } }))));
}

describe("usePreviews", () => {
  beforeEach(() => {
    preview.mockClear();
    resetPreviews();
    TEST_SERVICE.current = { preview } as unknown as IGameService;
    act(() => useGameStore.getState().take(TEST_REPORT));
  });

  it("should have the model previews of the document rendered for as long as the editor shows", () => {
    renderHook(() => usePreviews());
    add();

    expect(preview).toHaveBeenCalledOnce();
  });

  it("should stop once the editor is gone", () => {
    const { unmount } = renderHook(() => usePreviews());

    unmount();
    add();

    expect(preview).not.toHaveBeenCalled();
  });
});
