import type { JSX } from "react";

import { useState } from "react";
import { EAnswer } from "../../../core/enums/answer.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../ui/alert-dialog.tsx";



/**
 * @description
 * The question the editor asks before doing something that cannot be taken back, over everything else:
 * what is asked, what going ahead does, and a button for each answer. The focus starts on Cancel,
 * so that Enter pressed by habit does nothing, and Escape cancels as well. A click outside it answers nothing.
 * The button that goes ahead says what it does, and shows when that loses something.
 * It keeps showing what it asked while it closes, so that it does not empty on its way out.
 *
 * @returns The rendered question, or nothing while none is asked
 */
function QuestionDialog(): JSX.Element {
  const question = useDialogStore(state => state.question);
  const answer = useDialogStore(state => state.answer);
  const [shown, setShown] = useState(question);

  if (question !== null && question !== shown) {
    setShown(question);
  }

  return (
    <AlertDialog open={question !== null} onOpenChange={open => !open && answer(EAnswer.CANCEL)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.message}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>

          {shown !== null && shown.alternative !== null && (
            <AlertDialogAction variant="outline" onClick={() => answer(EAnswer.ALTERNATIVE)}>{shown.alternative}</AlertDialogAction>
          )}

          <AlertDialogAction variant={shown?.destructive === true ? "destructive" : "default"} onClick={() => answer(EAnswer.CONFIRM)}>
            {shown?.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default QuestionDialog;
