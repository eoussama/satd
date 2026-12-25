import type { JSX } from "react";

import { formatZoom } from "../../../core/view/zoom.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useViewStore } from "../../../state/view.state.ts";
import IssueCount from "../../issues/issue-count/IssueCount.tsx";
import SaveStatus from "../../project/save-status/SaveStatus.tsx";
import CursorPosition from "../cursor-position/CursorPosition.tsx";
import SelectionStatus from "../selection-status/SelectionStatus.tsx";
import ViewStatus from "../view-status/ViewStatus.tsx";



/**
 * @description
 * The status bar, along the bottom of the window: how many TextDraws the document has
 * and how many of them are selected, how many issues it has, whether everything is saved, and what is selected and how large it is,
 * and at its other end where the pointer is on the game's screen, which view the stage shows, the zoom,
 * and the version of the editor.
 * Nothing in it breaks onto a second line, however long a number gets.
 *
 * @returns The rendered status bar
 */
function StatusBar(): JSX.Element {
  const count = useSettledDocument(state => state.history.present.state.textdraws.length);
  const selected = useSettledDocument(state => state.selection.length);
  const zoom = useViewStore(state => formatZoom(state.camera.zoom));
  const textdraws = `${count} ${count === 1 ? "TextDraw" : "TextDraws"}`;

  return (
    <footer className="box-content flex h-6 shrink-0 items-center justify-between gap-4 border-t bg-panel px-3 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
      <div className="flex min-w-0 items-center gap-2">
        <p role="status">{selected > 0 ? `${textdraws}, ${selected} selected` : textdraws}</p>
        <IssueCount />
        <SaveStatus />
        <SelectionStatus />
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <CursorPosition />

        <ViewStatus />

        <p title="Zoom" className="min-w-11 text-right">{zoom}</p>

        <span>{`v${__APP_VERSION__}`}</span>
      </div>
    </footer>
  );
}

export default StatusBar;
