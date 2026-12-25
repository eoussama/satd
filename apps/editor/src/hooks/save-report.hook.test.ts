import { createTextDraw } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { addTextDraw } from "../core/document/document.helper.ts";
import { EBackground } from "../core/enums/background.enum.ts";
import { ESaveStatus } from "../core/enums/save-status.enum.ts";
import { ESaveTone } from "../core/enums/save-tone.enum.ts";
import { EStorageFailure } from "../core/enums/storage-failure.enum.ts";
import { readProjectMark } from "../core/project/mark.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useExportStore } from "../state/export.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useViewStore } from "../state/view.state.ts";
import { useSaveReport } from "./save-report.hook.ts";



/**
 * @description
 * Add a TextDraw to the store's document, as one step
 */
function add(): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
}

describe("useSaveReport", () => {
  it("should say that everything is saved to start with", () => {
    expect(renderHook(() => useSaveReport()).result.current).toMatchObject({ tone: ESaveTone.DONE, text: "Saved" });
  });

  it("should follow the saving as the project store tells of it", () => {
    const { result } = renderHook(() => useSaveReport());

    act(() => useProjectStore.getState().report(ESaveStatus.SAVING));

    expect(result.current.text).toBe("Saving");

    act(() => useProjectStore.getState().report(ESaveStatus.FAILED, EStorageFailure.FULL));

    expect(result.current).toMatchObject({ tone: ESaveTone.FAILED, text: "Not saved: the storage of this browser is full" });
  });

  it("should name the file the project is tied to, and say when it falls behind and catches up", () => {
    const { result } = renderHook(() => useSaveReport());

    act(() => useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() }));

    expect(result.current.text).toBe("Saved to hud.satd.json");

    act(add);

    expect(result.current).toMatchObject({ tone: ESaveTone.BEHIND, text: "hud.satd.json has unsaved changes" });

    act(() => useDocumentStore.getState().undo());

    expect(result.current.text).toBe("Saved to hud.satd.json");
  });

  it("should call the file behind once the screen or what is hidden changes, and not once the camera moves", () => {
    const { result } = renderHook(() => useSaveReport());

    act(() => useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() }));
    act(() => useViewStore.getState().panBy({ x: 40, y: 0 }));

    expect(result.current.tone).toBe(ESaveTone.DONE);

    act(() => useViewStore.getState().setScreen({ width: 1280, height: 720 }));

    expect(result.current.tone).toBe(ESaveTone.BEHIND);

    act(() => useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() }));
    act(() => useDocumentStore.getState().setHidden(["a"], true));

    expect(result.current.tone).toBe(ESaveTone.BEHIND);
  });

  it("should call the file behind once what is behind the TextDraws changes, or how the project is exported", () => {
    const { result } = renderHook(() => useSaveReport());

    act(() => useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() }));
    act(() => useViewStore.getState().setBackground({ kind: EBackground.CHECKERBOARD, color: 0 }));

    expect(result.current.tone).toBe(ESaveTone.BEHIND);

    act(() => useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() }));

    expect(result.current.tone).toBe(ESaveTone.DONE);

    act(() => useExportStore.getState().setPawn({ functions: true }));

    expect(result.current.tone).toBe(ESaveTone.BEHIND);
  });
});
