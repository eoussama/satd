import type { JSX } from "react";

import type { IHelpEntryProps } from "../../../core/types/props/help-entry.props.type.ts";

import { t } from "@satd/language";
import { BookOpen, CircleCheck, CircleDashed, CircleDot, CircleQuestionMark } from "lucide-react";
import { HELP_PAGES } from "../../../core/consts/help.const.ts";
import { EHelpKind } from "../../../core/enums/help-kind.enum.ts";
import { useHelpStore } from "../../../state/help.state.ts";
import HelpLine from "../help-line/HelpLine.tsx";



/**
 * @description
 * The line of something the help has to read. That of a tutorial tells how long it takes, or how far somebody is in it.
 *
 * @param props - The help entry props
 * @returns The rendered line
 */
function HelpItem(props: IHelpEntryProps): JSX.Element {
  const { entry: { id, kind, minutes = 0, title } } = props;
  const step = useHelpStore(state => state.steps[id] ?? null);
  const isDone = useHelpStore(state => state.done.includes(id));
  const open = (): void => useHelpStore.getState().read(id);

  if (kind !== EHelpKind.TUTORIAL) {
    return <HelpLine icon={kind === EHelpKind.GUIDE ? <BookOpen className="text-muted-foreground" /> : <CircleQuestionMark className="text-muted-foreground" />} title={title} onClick={open} />;
  }

  if (step !== null) {
    return <HelpLine icon={<CircleDot className="text-primary" />} title={title} label={t("help.titleBegun", { title })} note={t("common.countOfAll", { count: step + 1, all: HELP_PAGES[id]?.length ?? 0 })} onClick={open} />;
  }

  return <HelpLine icon={isDone ? <CircleCheck className="text-primary" /> : <CircleDashed className="text-muted-foreground" />} title={title} label={isDone ? t("help.titleDone", { title }) : undefined} note={t("help.countMinutes", { count: minutes })} onClick={open} />;
}

export default HelpItem;
