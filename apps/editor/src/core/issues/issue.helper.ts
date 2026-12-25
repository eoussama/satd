import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { ESeverity } from "@satd/model";



/**
 * @description
 * Find how much the worst issue of each TextDraw matters
 *
 * @param issues - The issues with a document
 * @returns The worst severity of each TextDraw that has an issue, by its id
 */
export function toSeverities(issues: ReadonlyArray<Pick<IEditorIssue, "severity" | "textdrawId">>): Map<string, TSeverity> {
  const severities = new Map<string, TSeverity>();

  for (const { textdrawId, severity } of issues) {
    if (textdrawId !== null && severity >= (severities.get(textdrawId) ?? severity)) {
      severities.set(textdrawId, severity);
    }
  }

  return severities;
}

/**
 * @description
 * Find how much the worst of some issues matters
 *
 * @param issues - The issues
 * @returns The worst severity among them, or null when there is no issue
 */
export function getWorstSeverity(issues: ReadonlyArray<IEditorIssue>): TNullable<TSeverity> {
  if (issues.length === 0) {
    return null;
  }

  return issues.some(issue => issue.severity === ESeverity.ERROR) ? ESeverity.ERROR : ESeverity.WARNING;
}

/**
 * @description
 * Check if two lists of issues say the same: the same rules broken by the same TextDraws in the same words, in the same order
 *
 * @param first - A list of issues
 * @param second - Another list of issues
 * @returns True if nothing tells the two apart, false otherwise
 */
export function isSameIssues(first: ReadonlyArray<IEditorIssue>, second: ReadonlyArray<IEditorIssue>): boolean {
  return first.length === second.length && first.every((issue, index) => {
    const other = second[index];

    return issue.code === other?.code && issue.textdrawId === other.textdrawId && issue.message === other.message && issue.severity === other.severity;
  });
}

/**
 * @description
 * Say how many issues there are, in words
 *
 * @param count - The number of issues
 * @returns The count, such as "No issues", "1 issue" or "12 issues"
 */
export function formatIssueCount(count: number): string {
  return count === 0 ? "No issues" : `${count} ${count === 1 ? "issue" : "issues"}`;
}

/**
 * @description
 * Name a severity, as the list of issues tells a reader of the screen
 *
 * @param severity - The severity
 * @returns "Error" or "Warning"
 */
export function formatSeverity(severity: TSeverity): string {
  return severity === ESeverity.ERROR ? "Error" : "Warning";
}
