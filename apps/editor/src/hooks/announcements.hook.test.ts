import { createTextDraw } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ANNOUNCE_REST } from "../core/consts/announce.const.ts";
import { ANNOUNCE_PART } from "../core/consts/part.const.ts";
import { addTextDraw } from "../core/document/document.helper.ts";
import { useAnnounceStore } from "../state/announce.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useAnnouncements } from "./announcements.hook.ts";



/**
 * @description
 * Add a TextDraw to the document, and let everything rest
 *
 * @param name - What it is called
 */
function add(name: string): void {
  act(() => useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: name, name }))));
  act(() => void vi.advanceTimersByTime(ANNOUNCE_REST));
}

describe("the announcements of the editor", () => {
  beforeAll(async () => {
    await ANNOUNCE_PART.load();
  });

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should tell of what changes for as long as the editor shows", () => {
    const { unmount } = renderHook(() => useAnnouncements());

    add("Title");
    expect(useAnnounceStore.getState().said.map(({ message }) => message)).toEqual(["Title added, text"]);

    unmount();
    add("Clock");
    expect(useAnnounceStore.getState().said).toHaveLength(1);
  });
});
