import { createDocument } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EDialog } from "../core/enums/dialog.enum.ts";
import { takeGameDrop } from "../core/game/game.helper.ts";
import { createProject, serializeProject } from "../core/project/project.helper.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useImportStore } from "../state/import.state.ts";
import { createDrop } from "../test/folder.ts";
import { useFileDrop } from "./file-drop.hook.ts";



vi.mock("../core/game/game.helper.ts", () => ({ takeGameDrop: vi.fn(async () => {}) }));



/**
 * @description
 * Tell the window of a drag, the way a browser does
 *
 * @param type - What the drag does: it enters, moves on, leaves or is dropped
 * @param files - The files that are dragged, none for a drag of something else
 * @returns Whether the editor handled the drag, which keeps the browser from doing what it does with it
 */
function drag(type: string, files: ReadonlyArray<File> = [new File(["{}"], "hud.satd.json")]): boolean {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const dataTransfer = {
    types: files.length > 0 ? ["Files"] : ["text/plain"],
    items: files.map(file => ({ kind: "file", getAsFile: () => file })),
    files,
  };

  Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
  act(() => void window.dispatchEvent(event));

  return event.defaultPrevented;
}

describe("useFileDrop", () => {
  it("should tell that no file is dragged to start with", () => {
    expect(renderHook(() => useFileDrop()).result.current).toBe(false);
  });

  it("should tell while a file is dragged over the window, however many of its elements the drag crosses", () => {
    const { result } = renderHook(() => useFileDrop());

    drag("dragenter");
    drag("dragenter");

    expect(result.current).toBe(true);

    drag("dragleave");

    expect(result.current).toBe(true);

    drag("dragleave");

    expect(result.current).toBe(false);
  });

  it("should tell the browser a file can be dropped, and take nothing of a drag of anything else", () => {
    const { result } = renderHook(() => useFileDrop());

    expect(drag("dragenter")).toBe(true);
    expect(drag("dragover")).toBe(true);

    drag("dragleave");

    expect(drag("dragenter", [])).toBe(false);
    expect(drag("drop", [])).toBe(false);
    expect(result.current).toBe(false);
  });

  it("should let a text or a link be dropped in a field alone, and keep the browser from opening it anywhere else", () => {
    const field = document.body.appendChild(document.createElement("textarea"));
    const link = { types: ["text/uri-list", "text/plain"], dropEffect: "copy" };

    renderHook(() => useFileDrop());

    for (const [target, isKept, effect] of [[field, false, "copy"], [document.body, true, "none"]] as const) {
      const event = new Event("dragover", { bubbles: true, cancelable: true });

      Object.defineProperty(event, "dataTransfer", { value: link });
      target.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(isKept);
      expect(link.dropEffect).toBe(effect);
    }

    field.remove();
  });

  it("should show the code of a script that is dropped in the dialog that imports", async () => {
    renderHook(() => useFileDrop());

    expect(drag("drop", [new File(["new Text:a;"], "hud.pwn")])).toBe(true);

    await vi.waitFor(() => expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN));

    expect(useImportStore.getState()).toMatchObject({ source: "new Text:a;", file: "hud.pwn" });
  });

  it("should open the project of the file that is dropped, and keep the browser from opening the file", async () => {
    const { result } = renderHook(() => useFileDrop());
    const file = new File([serializeProject(createProject(createDocument({ name: "Speedometer" })))], "speedometer.satd.json");

    drag("dragenter", [file]);

    expect(drag("drop", [file])).toBe(true);
    expect(result.current).toBe(false);

    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer"));
  });

  it("should take a folder that is dropped for the game's, and open no project of it", () => {
    const { result } = renderHook(() => useFileDrop());
    const event = new Event("drop", { bubbles: true, cancelable: true });
    const transfer = createDrop(new Map([["data/fonts.dat", Uint8Array.from([1])]]));

    Object.defineProperty(event, "dataTransfer", { value: transfer });
    act(() => void window.dispatchEvent(event));

    expect(event.defaultPrevented).toBe(true);
    expect(takeGameDrop).toHaveBeenCalledWith(transfer);
    expect(result.current).toBe(false);
  });

  it("should take a file of the game that is dropped on its own for the game's too", () => {
    renderHook(() => useFileDrop());
    vi.mocked(takeGameDrop).mockClear();

    drag("drop", [new File(["x"], "fonts.txd")]);

    expect(takeGameDrop).toHaveBeenCalledOnce();
  });

  it("should take nothing while the custom models are open, whose form takes files, and still keep the browser from opening one", () => {
    vi.mocked(takeGameDrop).mockClear();
    useDialogStore.getState().openCustoms();

    const { result } = renderHook(() => useFileDrop());

    drag("dragenter", [new File(["x"], "chair.txd")]);
    expect(result.current).toBe(false);
    expect(drag("drop", [new File(["x"], "chair.txd")])).toBe(true);
    expect(takeGameDrop).not.toHaveBeenCalled();
  });

  it("should stop listening once the editor is gone", () => {
    renderHook(() => useFileDrop()).unmount();

    expect(drag("dragenter")).toBe(false);
    expect(drag("drop")).toBe(false);
  });
});
