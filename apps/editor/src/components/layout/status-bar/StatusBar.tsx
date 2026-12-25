import type { JSX } from "react";

import { useDocumentStore } from "../../../state/document.state.ts";



/**
 * @description
 * The status bar, along the bottom of the window: how many TextDraws the document has
 * and how many of them are selected, and the version of the editor at its other end.
 *
 * @returns The rendered status bar
 */
function StatusBar(): JSX.Element {
  const count = useDocumentStore(state => state.history.present.state.textdraws.length);
  const selected = useDocumentStore(state => state.selection.length);
  const textdraws = `${count} ${count === 1 ? "TextDraw" : "TextDraws"}`;

  return (
    <footer className="box-content flex h-6 shrink-0 items-center justify-between border-t bg-panel px-3 text-xs text-muted-foreground tabular-nums">
      <p role="status">{selected > 0 ? `${textdraws}, ${selected} selected` : textdraws}</p>

      <span>{`v${__APP_VERSION__}`}</span>
    </footer>
  );
}

export default StatusBar;
