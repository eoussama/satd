import type { JSX } from "react";

import type { IHelpEntryProps } from "../../../core/types/props/help-entry.props.type.ts";

import { t } from "@satd/language";
import { useEffect, useRef } from "react";
import { HELP_PAGES } from "../../../core/consts/help.const.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useHelpStore } from "../../../state/help.state.ts";
import { Button } from "../../ui/button.tsx";
import HelpBlocks from "../help-blocks/HelpBlocks.tsx";
import HelpText from "../help-text/HelpText.tsx";



/**
 * @description
 * A tutorial, a step at a time. Where somebody is in it is kept, so it goes on there another day.
 *
 * @param props - The help entry props
 * @returns The rendered step, over the ways back and on
 */
function HelpLesson(props: IHelpEntryProps): JSX.Element {
  const { entry: { id } } = props;
  const pages = HELP_PAGES[id] ?? [];
  const at = Math.min(useHelpStore(state => state.steps[id] ?? 0), pages.length - 1);
  const page = pages[at];
  const isLast = at === pages.length - 1;
  const { finish, goTo } = useHelpStore.getState();
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [at]);

  return (
    <>
      <div ref={bodyRef} tabIndex={-1} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-4 pt-4 pb-5 outline-none">
        <div aria-hidden="true" className="flex gap-1">
          {pages.map((one, index) => <span key={one.title} className={cn("h-1 flex-1 rounded-full", index <= at ? "bg-primary" : "bg-accent")} />)}
        </div>

        <div aria-live="polite">
          <p className="text-xs text-muted-foreground">{t("help.stepNumberOfAll", { number: at + 1, all: pages.length })}</p>
          <h3 className="text-base font-semibold text-pretty">{typeof page?.title === "string" && <HelpText text={page.title} />}</h3>
        </div>

        <HelpBlocks key={at} blocks={page?.blocks ?? []} />
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t px-4 py-3">
        {at > 0 ? <Button variant="ghost" className="-ms-2.5" onClick={() => goTo(id, at - 1)}>{t("common.back")}</Button> : <span />}
        <Button onClick={() => isLast ? finish(id) : goTo(id, at + 1)}>{isLast ? t("setup.done") : t("setup.next")}</Button>
      </div>
    </>
  );
}

export default HelpLesson;
