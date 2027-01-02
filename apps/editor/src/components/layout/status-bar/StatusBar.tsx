import type { JSX } from "react";

import { t } from "@satd/language";
import { revealFocused } from "../../../core/utils/keyboard.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useTypingStore } from "../../../state/typing.state.ts";
import IssueCount from "../../issues/issue-count/IssueCount.tsx";
import SaveStatus from "../../project/save-status/SaveStatus.tsx";
import CursorPosition from "../cursor-position/CursorPosition.tsx";
import SelectionStatus from "../selection-status/SelectionStatus.tsx";
import ToolStatus from "../tool-status/ToolStatus.tsx";
import TypingStatus from "../typing-status/TypingStatus.tsx";
import ViewStatus from "../view-status/ViewStatus.tsx";



/**
 * @description
 * The status bar, along the bottom of the window: how many TextDraws the document has
 * and how many of them are selected, how many issues it has, whether everything is saved, and what is selected and how large it is,
 * or while a tool is taken up what it does, and while a text is typed on the canvas what the code at the caret does,
 * and at its other end where the pointer is on the game's screen, which view the stage shows, and the version of the editor,
 * each as far from the next.
 * The zoom is not among them: the bar over the stage shows it, where it is changed too.
 * What it says is no paragraph, so that whoever has the browser put more room between those still has the words within the bar.
 * Nothing in it breaks onto a second line, however long a number gets. In a narrow window it scrolls sideways.
 *
 * @returns The rendered status bar
 */
function StatusBar(): JSX.Element {
  const count = useSettledDocument(state => state.history.present.state.textdraws.length);
  const selected = useSettledDocument(state => state.selection.length);
  const tool = useToolStore(state => state.tool);
  const isTyping = useTypingStore(state => state.hint !== null);
  const textdraws = t("common.textdraws", { count });
  const isStart = useAtStart();

  return (
    <footer data-area="status-bar" onFocus={revealFocused} className="box-content flex h-6 shrink-0 items-center justify-between gap-4 border-t bg-panel px-3 text-xs whitespace-nowrap text-muted-foreground tabular-nums max-sm:h-auto max-sm:min-h-6 max-sm:overflow-x-auto max-sm:*:shrink-0 max-sm:scroll-px-2 max-sm:[scrollbar-width:thin]">
      {isStart
        ? <span>{t("start.everythingIsKeptInThisBrowser")}</span>
        : (
            <div className="flex min-w-0 items-center gap-2">
              {/* What is selected is told by the announcer, in more words than how many. */}
              <span role="status" aria-live="off">{selected > 0 ? t("layout.statusBar.textdrawsSelectedSelected", { textdraws, selected }) : textdraws}</span>
              <IssueCount />
              <SaveStatus />
              {isTyping ? <TypingStatus /> : tool === null ? <SelectionStatus /> : <ToolStatus tool={tool} />}
            </div>
          )}

      <div data-slot="status-end" className="flex shrink-0 items-center gap-6">
        {!isStart && (
          <>
            <CursorPosition />
            <ViewStatus />
          </>
        )}

        <span>{`v${__APP_VERSION__}`}</span>
      </div>
    </footer>
  );
}

export default StatusBar;
