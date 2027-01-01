import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { t } from "@satd/language";
import { ESeverity } from "@satd/model";



/**
 * @description
 * Find how much the worst issue of each TextDraw matters
 *
 * @param issues - The issues with a document
 * @returns The worst severity of each TextDraw that has an issue, by its id. A note is none.
 */
export function toSeverities(issues: ReadonlyArray<Pick<IEditorIssue, "severity" | "textdrawId">>): Map<string, TSeverity> {
  const severities = new Map<string, TSeverity>();

  for (const { textdrawId, severity } of issues) {
    if (textdrawId !== null && severity !== null && severity >= (severities.get(textdrawId) ?? severity)) {
      severities.set(textdrawId, severity);
    }
  }

  return severities;
}

/**
 * @description
 * Count what is wrong among some issues. A note says of nothing that it is wrong, and does not count.
 *
 * @param issues - The issues
 * @returns How many of them are no notes
 */
export function countIssues(issues: ReadonlyArray<IEditorIssue>): number {
  return issues.filter(issue => issue.severity !== null).length;
}

/**
 * @description
 * Find how much the worst of some issues matters
 *
 * @param issues - The issues
 * @returns The worst severity among them, or null when there is no issue, or nothing but notes
 */
export function getWorstSeverity(issues: ReadonlyArray<IEditorIssue>): TNullable<TSeverity> {
  if (countIssues(issues) === 0) {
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
  return count === 0 ? t("issues.issue.noIssues") : t("common.issues", { count });
}

/**
 * @description
 * Name a severity, as the list of issues tells a reader of the screen
 *
 * @param severity - The severity, or null for a note
 * @returns "Error", "Warning" or "Note"
 */
export function formatSeverity(severity: TNullable<TSeverity>): string {
  if (severity === null) {
    return t("issues.issue.note");
  }

  return severity === ESeverity.ERROR ? t("issues.issue.error") : t("issues.issue.warning");
}
