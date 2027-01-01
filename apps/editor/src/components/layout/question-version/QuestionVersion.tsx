import type { JSX } from "react";

import type { IQuestionVersionProps } from "../../../core/types/props/question-version.props.type.ts";

import { t } from "@satd/language";
import { useId, useState } from "react";
import { formatAge, formatCount, formatTime } from "../../../core/project/time.helper.ts";
import { AlertDialogAction } from "../../ui/alert-dialog.tsx";



/**
 * @description
 * One of the two versions of a project a question sets side by side: where it is, what it is called, how many TextDraws it has
 * and when it was changed, with a word on the newer one. Under them is what becomes of the other version when this one goes on,
 * and the button that says so.
 *
 * @param props - The question version props
 * @returns The rendered version
 */
function QuestionVersion(props: IQuestionVersionProps): JSX.Element {
  const { version, newer, onChoose } = props;
  const id = useId();

  // How long ago it was changed is counted from when the question is asked, which is when this is made.
  const [now] = useState(() => Date.now());

  return (
    <section data-slot="question-version" aria-labelledby={id} className="flex min-w-0 flex-col rounded-md border bg-panel p-3">
      <h3 id={id} className="flex h-5 items-center gap-2 text-xs text-muted-foreground">
        {version.title}
        {newer && <span className="ml-auto rounded-sm bg-accent px-1.5 text-[0.6875rem] leading-4 text-foreground">{t("layout.questionVersion.newer")}</span>}
      </h3>

      <p className="truncate font-semibold" title={version.name}>{version.name}</p>
      <p className="tabular-nums">{formatCount(version.count)}</p>
      <p className="tabular-nums">{t("layout.changedAt", { at: formatAge(version.changedAt, now) })}</p>
      <p className="text-xs text-muted-foreground tabular-nums">{formatTime(version.changedAt)}</p>

      <p className="mt-2 mb-3 flex-1 text-xs text-pretty text-muted-foreground">{version.outcome}</p>

      <AlertDialogAction variant="outline" className="w-full" onClick={onChoose}>{version.choose}</AlertDialogAction>
    </section>
  );
}

export default QuestionVersion;
