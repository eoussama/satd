import { createTextDraw, EIssueCode } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { watchIssues } from "./validation.helper.ts";



/**
 * @description
 * Add a TextDraw to the document, as one step
 *
 * @param id - The id of the TextDraw, which is its name too
 * @param text - Its text
 */
function add(id: string, text: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, text })));
}

/**
 * @description
 * Read the rules the issues of the store break
 *
 * @returns The code of each issue
 */
function codes(): Array<string> {
  return useIssuesStore.getState().issues.map(issue => issue.code);
}

describe("watching the document for issues", () => {
  let stop: () => void = () => {};

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("should validate the document as it is when the watching starts, at once", () => {
    add("a", "");
    stop = watchIssues(150);

    expect(codes()).toEqual([EIssueCode.EMPTY_TEXT]);
  });

  it("should validate a moment after the document changes, and not as it changes", () => {
    stop = watchIssues(150);
    add("a", "");

    expect(codes()).toEqual([]);

    vi.advanceTimersByTime(149);

    expect(codes()).toEqual([]);

    vi.advanceTimersByTime(1);

    expect(codes()).toEqual([EIssueCode.EMPTY_TEXT]);
  });

  it("should start the wait anew with every change, and validate once when they stop", () => {
    const report = vi.spyOn(useIssuesStore.getState(), "report");

    stop = watchIssues(150);
    report.mockClear();
    add("a", "");
    vi.advanceTimersByTime(100);
    add("b", "*");
    vi.advanceTimersByTime(100);

    expect(report).not.toHaveBeenCalled();

    vi.advanceTimersByTime(50);

    expect(report).toHaveBeenCalledTimes(1);
    expect(codes()).toEqual([EIssueCode.EMPTY_TEXT, EIssueCode.LEADING_ASTERISK]);
  });

  it("should have no issue left once what was wrong is fixed, or undone", () => {
    stop = watchIssues(150);
    add("a", "");
    vi.advanceTimersByTime(150);
    useDocumentStore.getState().undo();
    vi.advanceTimersByTime(150);

    expect(codes()).toEqual([]);
  });

  it("should not validate for what is not the document: the selection, and what is hidden or locked", () => {
    add("a", "Score");
    stop = watchIssues(150);

    const report = vi.spyOn(useIssuesStore.getState(), "report");

    useDocumentStore.getState().select(["a"]);
    useDocumentStore.getState().setHidden(["a"], true);
    useDocumentStore.getState().setLocked(["a"], true);
    vi.advanceTimersByTime(1000);

    expect(report).not.toHaveBeenCalled();
  });

  it("should give up on a validation that was waiting once it is stopped", () => {
    stop = watchIssues(150);
    add("a", "");
    stop();
    vi.advanceTimersByTime(1000);

    expect(codes()).toEqual([]);
  });
});
