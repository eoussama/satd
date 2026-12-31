import { createTextDraw, EIssueCode } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { VALIDATION_DELAY } from "../core/consts/issue.const.ts";
import { ISSUES_PART } from "../core/consts/part.const.ts";
import { addTextDraw } from "../core/document/document.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useIssuesStore } from "../state/issues.state.ts";
import { useIssues } from "./issues.hook.ts";



describe("useIssues", () => {
  beforeAll(async () => {
    await ISSUES_PART.load();
  });

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should tell the issues store what is wrong with the document, a moment after it changes", () => {
    renderHook(() => useIssues());

    act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "*" }))));

    expect(useIssuesStore.getState().issues).toEqual([]);

    act(() => void vi.advanceTimersByTime(VALIDATION_DELAY));

    expect(useIssuesStore.getState().issues.map(issue => issue.code)).toEqual([EIssueCode.LEADING_ASTERISK]);
  });

  it("should stop once the editor is gone", () => {
    const { unmount } = renderHook(() => useIssues());

    unmount();
    act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "*" }))));
    act(() => void vi.advanceTimersByTime(VALIDATION_DELAY));

    expect(useIssuesStore.getState().issues).toEqual([]);
  });
});
