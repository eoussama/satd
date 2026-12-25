import type { IIssue } from "@satd/model";

import { EIssueCode, ESeverity } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { useIssuesStore } from "./issues.state.ts";



const ISSUE: IIssue = { code: EIssueCode.EMPTY_TEXT, severity: ESeverity.ERROR, textdrawId: "a", message: "The text is empty." };

describe("the issues store", () => {
  it("should start with no issue", () => {
    expect(useIssuesStore.getState().issues).toEqual([]);
    expect(useIssuesStore.getState().severities.size).toBe(0);
  });

  it("should take the issues it is told of, and how much the worst of each TextDraw matters", () => {
    useIssuesStore.getState().report([ISSUE]);

    expect(useIssuesStore.getState().issues).toEqual([ISSUE]);
    expect(useIssuesStore.getState().severities.get("a")).toBe(ESeverity.ERROR);
  });

  it("should have no issue again once it is told of none", () => {
    useIssuesStore.getState().report([ISSUE]);
    useIssuesStore.getState().report([]);

    expect(useIssuesStore.getState().issues).toEqual([]);
    expect(useIssuesStore.getState().severities.size).toBe(0);
  });

  it("should tell no listener of issues that say what the last ones said", () => {
    useIssuesStore.getState().report([ISSUE]);

    const listener = vi.fn();
    const unsubscribe = useIssuesStore.subscribe(listener);

    useIssuesStore.getState().report([{ ...ISSUE }]);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
