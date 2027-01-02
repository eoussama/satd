import type { JSX } from "react";

import { t } from "@satd/language";
import { Bug, Copy, ExternalLink, Keyboard, Route } from "lucide-react";
import { useState } from "react";
import { PROBLEM_URL } from "../../../core/consts/about.const.ts";
import { HELP_ENTRIES, QUESTIONS_SHOWN } from "../../../core/consts/help-entry.const.ts";
import { EHelpAct } from "../../../core/enums/help-act.enum.ts";
import { EHelpKind } from "../../../core/enums/help-kind.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { HELP_ACTS } from "../../../core/help/act.helper.ts";
import { startTour } from "../../../core/setup/start.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import WebLink from "../../generic/web-link/WebLink.tsx";
import { Button } from "../../ui/button.tsx";
import HelpItem from "../help-item/HelpItem.tsx";
import HelpLine from "../help-line/HelpLine.tsx";
import HelpPart from "../help-part/HelpPart.tsx";



/**
 * @description
 * Everything the help has, under what it is: the tutorials, the guides, the first of the questions, and what else there is for whoever looks for help.
 *
 * @returns The rendered lists
 */
function HelpLists(): JSX.Element {
  const [isWhole, setIsWhole] = useState(false);
  const questions = HELP_ENTRIES.filter(({ kind }) => kind === EHelpKind.QUESTION);
  const { run, title } = HELP_ACTS[EHelpAct.COPY_GUIDE];

  return (
    <>
      <HelpPart title={t("help.tutorials")}>
        {HELP_ENTRIES.filter(({ kind }) => kind === EHelpKind.TUTORIAL).map(entry => <HelpItem key={entry.id} entry={entry} />)}
      </HelpPart>

      <HelpPart title={t("help.guides")}>
        {HELP_ENTRIES.filter(({ kind }) => kind === EHelpKind.GUIDE).map(entry => <HelpItem key={entry.id} entry={entry} />)}
      </HelpPart>

      <HelpPart
        title={t("help.questions")}
        action={(
          <Button variant="ghost" size="sm" aria-expanded={isWhole} onClick={() => setIsWhole(!isWhole)}>
            {isWhole ? t("start.showLess") : t("export.allCount", { count: questions.length })}
          </Button>
        )}
      >
        {(isWhole ? questions : questions.slice(0, QUESTIONS_SHOWN)).map(entry => <HelpItem key={entry.id} entry={entry} />)}
      </HelpPart>

      <HelpPart title={t("export.optionMore.more")}>
        <HelpLine icon={<Route className="text-muted-foreground" />} title={t("firstSteps.takeTheTour")} onClick={() => void startTour()} />
        <HelpLine icon={<Keyboard className="text-muted-foreground" />} title={t("common.shortcuts")} onClick={() => useDialogStore.getState().openSettings(ESettingsSection.SHORTCUTS)} />
        <HelpLine icon={<Copy className="text-muted-foreground" />} title={title} onClick={run} />

        <WebLink href={PROBLEM_URL} className="flex min-h-7 items-center gap-2.5 rounded-md px-2 text-sm transition-colors hover:bg-muted active:bg-accent focus-frame">
          <Bug aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">{t("help.reportAProblem")}</span>
          <ExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
        </WebLink>
      </HelpPart>
    </>
  );
}

export default HelpLists;
