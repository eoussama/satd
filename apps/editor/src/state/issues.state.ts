import type { IEditorIssue } from "../core/types/issue.type.ts";
import type { IIssuesState } from "../core/types/state/issues-state.type.ts";

import { create } from "zustand";
import { isSameIssues, toSeverities } from "../core/issues/issue.helper.ts";



/**
 * @description
 * State management store for what is wrong with the document.
 * It starts with no issue, which is what an empty document has.
 */
export const useIssuesStore = create<IIssuesState>((set, get) => ({

  /**
   * @description
   * The issues with the document, in the order the model lists them
   */
  issues: [],

  /**
   * @description
   * How much the worst issue of each TextDraw matters, by the id of the TextDraw
   */
  severities: new Map(),

  /**
   * @description
   * Take the issues the validation found
   *
   * @param issues - The issues with the document
   */
  report(issues: ReadonlyArray<IEditorIssue>): void {
    if (!isSameIssues(issues, get().issues)) {
      set({ issues, severities: toSeverities(issues) });
    }
  },
}));
