import type { JSX } from "react";

import type { TAway } from "../../../core/enums/away.enum.ts";

import { useRef, useState } from "react";
import { EAway } from "../../../core/enums/away.enum.ts";
import { goOnHere, saveLeftover } from "../../../core/project/handover.helper.ts";
import { startProject } from "../../../core/project/session.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../ui/alert-dialog.tsx";



/**
 * @description
 * What is said of each reason this window does not edit its project, before the name of the project is put to it
 */
const REASONS: Readonly<Record<TAway, readonly [title: string, message: string]>> = {
  [EAway.ELSEWHERE]: [
    "is open in another window",
    "One window edits a project at a time, so that neither writes over the other. Go on here to take it over: every change made there is kept first.",
  ],
  [EAway.TAKEN]: [
    "is open in another window now",
    "It was taken over there, with every change made here. Go on here to take it back, with what was changed since.",
  ],
  [EAway.UNKEPT]: [
    "is open in another window now",
    "It was taken over there without the last changes made here, which this browser could not keep. They are only in this window: save them to a file first.",
  ],
};

/**
 * @description
 * What lies over the whole editor while another window has the project this one shows: that it does, what became of the changes made here,
 * and the ways on, which are to take the project over, or to start another beside it. There is no closing it:
 * nothing that would be done under it would be kept.
 *
 * @returns The rendered dialog, or nothing while this window edits its project
 */
function AwayDialog(): JSX.Element {
  const away = useProjectStore(state => state.away);
  const name = useDocumentStore(state => state.history.present.state.name);
  const [shown, setShown] = useState({ away: away ?? EAway.ELSEWHERE, name });
  const [title, message] = REASONS[shown.away];
  const goRef = useRef<HTMLButtonElement>(null);

  // It keeps saying what it said while it fades, over a project that may be another by then.
  if (away !== null && (away !== shown.away || name !== shown.name)) {
    setShown({ away, name });
  }

  return (
    <AlertDialog open={away !== null}>
      <AlertDialogContent data-away={shown.away} initialFocus={goRef}>
        <AlertDialogHeader>
          <AlertDialogTitle>{`${shown.name} ${title}`}</AlertDialogTitle>
          <AlertDialogDescription>{message}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          {shown.away === EAway.UNKEPT
            ? <AlertDialogAction variant="outline" onClick={() => void goOnHere()}>Go on without them</AlertDialogAction>
            : <AlertDialogAction variant="outline" onClick={() => startProject()}>New project</AlertDialogAction>}

          {shown.away === EAway.UNKEPT
            ? <AlertDialogAction ref={goRef} onClick={() => void saveLeftover()}>Save to a file</AlertDialogAction>
            : <AlertDialogAction ref={goRef} onClick={() => void goOnHere()}>Go on here</AlertDialogAction>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default AwayDialog;
