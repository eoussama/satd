import type { JSX } from "react";

import type { IEditorIssue } from "../../../core/types/issue.type.ts";

import { t } from "@satd/language";
import { useMemo } from "react";
import { DOCUMENT_ISSUE_TITLE, ISSUE_ROW_HEIGHT } from "../../../core/consts/issue.const.ts";
import { EPreviewIssue } from "../../../core/enums/preview-issue.enum.ts";
import { formatSeverity } from "../../../core/issues/issue.helper.ts";
import { toModelNumber } from "../../../core/preview/command.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useKeptTop } from "../../../hooks/kept-top.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useVirtualList } from "../../../hooks/virtual-list.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";
import FolderButton from "../../models/folder-button/FolderButton.tsx";
import GiveButton from "../../models/give-button/GiveButton.tsx";



/**
 * @description
 * The list of issues: what the game or the server would refuse, drop or distort in the document, as the model tells it.
 * Each issue shows the mark of how much it matters, the name of the TextDraw it is with, and what is wrong in plain words,
 * cut after three lines and whole in its tooltip. What is good to know and wrong with nothing comes last, with the mark of a note.
 * A click on one selects its TextDraw, so that its properties show
 * where to fix it, and the issues of the selected TextDraws are lit. An issue with the document as a whole selects nothing.
 * One that goes away once the user's game folder is back within reach has the button that brings it back,
 * and one with a custom model whose files this browser does not have the one that asks for them.
 * Only the rows in view are rendered, so a document with thousands of issues lists them at once.
 *
 * @returns The rendered list, or what stands in for it while the document has no issue
 */
function IssueList(): JSX.Element {
  const issues = useIssuesStore(state => state.issues);
  const textdraws = useSettledDocument(state => state.history.present.state.textdraws);
  const selection = useSettledDocument(state => state.selection);
  const names = useMemo(() => new Map(textdraws.map(textdraw => [textdraw.id, textdraw.name])), [textdraws]);
  const models = useMemo(() => new Map(textdraws.map(({ id, preview }) => [id, toModelNumber(preview.model)])), [textdraws]);
  const selected = useMemo(() => new Set(selection), [selection]);
  const { ref, window, height } = useVirtualList<HTMLUListElement>(issues.length, ISSUE_ROW_HEIGHT, 4);
  const listRef = useKeptTop("issues", ref);

  /**
   * @description
   * Select the TextDraw an issue is with
   *
   * @param issue - The issue that is clicked
   */
  const onPick = (issue: IEditorIssue): void => {
    if (issue.textdrawId !== null) {
      useDocumentStore.getState().select([issue.textdrawId]);
    }
  };

  if (issues.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 px-6 text-center text-xs text-muted-foreground">
        <p className="font-medium text-foreground">{t("issues.issueList.noIssues")}</p>
        <p>{t("issues.theGameTakesTheDocumentAsIt")}</p>
      </div>
    );
  }

  return (
    <ul ref={listRef} aria-label={t("issues.issueList.issues")} className="relative h-full overflow-x-hidden overflow-y-auto">
      <li aria-hidden="true" role="presentation" style={{ height }} />

      {issues.slice(window.start, window.end).map((issue, offset) => {
        const index = window.start + offset;
        const title = issue.textdrawId === null ? DOCUMENT_ISSUE_TITLE : names.get(issue.textdrawId) ?? DOCUMENT_ISSUE_TITLE;
        const lit = issue.textdrawId !== null && selected.has(issue.textdrawId);
        const needsFolder = issue.code === EPreviewIssue.AWAY;
        const lost = issue.code === EPreviewIssue.LOST && issue.textdrawId !== null ? models.get(issue.textdrawId) : undefined;

        return (
          <li key={`${issue.textdrawId ?? ""}-${issue.code}-${index}`} className="absolute inset-x-0" style={{ top: index * ISSUE_ROW_HEIGHT, height: ISSUE_ROW_HEIGHT }}>
            <button
              type="button"
              tabIndex={0}
              title={issue.message}
              aria-current={lit || undefined}
              data-severity={formatSeverity(issue.severity).toLowerCase()}
              disabled={issue.textdrawId === null}
              className={cn(
                "flex size-full items-start gap-2 px-3 py-2 text-start text-xs not-disabled:hover:bg-muted focus-frame [--frame-offset:-2px] disabled:cursor-default",
                index < issues.length - 1 && "border-b",
                lit && "bg-selected shadow-[inset_2px_0_0_var(--primary)] not-disabled:hover:bg-accent",
              )}
              onClick={() => onPick(issue)}
            >
              <IssueMark severity={issue.severity} className="mt-px" />

              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium">
                  <span className="sr-only">{`${formatSeverity(issue.severity)}: `}</span>
                  {title}
                </span>

                <span className={cn("text-muted-foreground", needsFolder || lost !== undefined ? "line-clamp-2" : "line-clamp-3")}>{issue.message}</span>
              </span>
            </button>

            {needsFolder && <FolderButton className="absolute bottom-1.5 start-8.5" />}
            {lost !== undefined && <GiveButton model={lost} className="absolute bottom-1.5 start-8.5" />}
          </li>
        );
      })}
    </ul>
  );
}

export default IssueList;
