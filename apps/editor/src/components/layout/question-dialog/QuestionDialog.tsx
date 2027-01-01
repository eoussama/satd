import type { JSX } from "react";

import { t } from "@satd/language";
import { useRef, useState } from "react";
import { findLastFocus } from "../../../core/command-menu/field.helper.ts";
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
import QuestionVersion from "../question-version/QuestionVersion.tsx";



/**
 * @description
 * The question the editor asks before doing something that cannot be taken back, over everything else:
 * what is asked, what going ahead does, and a button for each answer. The focus starts on Cancel,
 * so that Enter pressed by habit does nothing, and Escape cancels as well. A click outside it answers nothing.
 * The button that goes ahead says what it does, and shows when that loses something.
 * A question about two versions of a project sets them side by side, each with the button that goes on with it.
 * It keeps showing what it asked while it closes, so that it does not empty on its way out.
 *
 * @returns The rendered question, or nothing while none is asked
 */
function QuestionDialog(): JSX.Element {
  const question = useDialogStore(state => state.question);
  const answer = useDialogStore(state => state.answer);
  const [shown, setShown] = useState(question);
  const cancelRef = useRef<HTMLButtonElement>(null);

  if (question !== null && question !== shown) {
    setShown(question);
  }

  if (shown !== null && "versions" in shown) {
    const [first, second] = shown.versions;

    return (
      <AlertDialog open={question !== null} onOpenChange={open => !open && answer(EAnswer.CANCEL)}>
        <AlertDialogContent className="sm:max-w-[32rem]" initialFocus={cancelRef} finalFocus={findLastFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>{shown.title}</AlertDialogTitle>
            <AlertDialogDescription>{shown.message}</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="grid grid-cols-2 gap-3">
            <QuestionVersion version={first} newer={first.changedAt > second.changedAt} onChoose={() => answer(EAnswer.FIRST)} />
            <QuestionVersion version={second} newer={second.changedAt > first.changedAt} onChoose={() => answer(EAnswer.SECOND)} />
          </div>

          <AlertDialogFooter>
            <AlertDialogAction variant="ghost" className="mr-auto -ml-2.5" onClick={() => answer(EAnswer.ALTERNATIVE)}>{shown.alternative}</AlertDialogAction>
            <AlertDialogCancel ref={cancelRef}>{t("layout.questionDialog.cancel")}</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <AlertDialog open={question !== null} onOpenChange={open => !open && answer(EAnswer.CANCEL)}>
      <AlertDialogContent finalFocus={findLastFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.message}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>{t("layout.questionDialog.cancel")}</AlertDialogCancel>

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
