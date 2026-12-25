import type { IFakeIndexedDb } from "../test/indexeddb.ts";

import { createTextDraw } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AUTOSAVE_DELAY } from "../core/consts/project.const.ts";
import { addTextDraw } from "../core/document/document.helper.ts";
import { ESaveStatus } from "../core/enums/save-status.enum.ts";
import { keepProject } from "../core/project/autosave.helper.ts";
import { startProject } from "../core/project/session.helper.ts";
import { closeDatabase } from "../core/storage/database.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { createFakeIndexedDb } from "../test/indexeddb.ts";
import { useProject } from "./project.hook.ts";



let fake: IFakeIndexedDb;

/**
 * @description
 * Add a TextDraw to the store's document, as one step
 */
function add(): void {
  act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" }))));
}

describe("useProject", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    startProject("one");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("should keep the project in the browser a moment after it changes, and tell the project store", async () => {
    renderHook(() => useProject());
    add();

    expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVING);

    await act(async () => vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY));
    await act(async () => keepProject());

    expect(fake.writes).toBe(1);
    expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["one"]);
  });

  it("should stop once the editor is gone", async () => {
    renderHook(() => useProject()).unmount();
    add();
    await act(async () => vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY * 2));

    expect(fake.writes).toBe(0);
  });
});
