import { createDocument } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createProject, serializeProject } from "../core/project/project.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useFileDrop } from "./file-drop.hook.ts";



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

  it("should tell the browser a file can be dropped, and leave a drag of anything else alone", () => {
    const { result } = renderHook(() => useFileDrop());

    expect(drag("dragenter")).toBe(true);
    expect(drag("dragover")).toBe(true);

    drag("dragleave");

    expect(drag("dragenter", [])).toBe(false);
    expect(drag("dragover", [])).toBe(false);
    expect(drag("drop", [])).toBe(false);
    expect(result.current).toBe(false);
  });

  it("should open the project of the file that is dropped, and keep the browser from opening the file", async () => {
    const { result } = renderHook(() => useFileDrop());
    const file = new File([serializeProject(createProject(createDocument({ name: "Speedometer" })))], "speedometer.satd.json");

    drag("dragenter", [file]);

    expect(drag("drop", [file])).toBe(true);
    expect(result.current).toBe(false);

    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer"));
  });

  it("should stop listening once the editor is gone", () => {
    renderHook(() => useFileDrop()).unmount();

    expect(drag("dragenter")).toBe(false);
    expect(drag("drop")).toBe(false);
  });
});
