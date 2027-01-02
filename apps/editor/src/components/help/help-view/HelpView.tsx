import type { JSX, KeyboardEvent } from "react";

import { t } from "@satd/language";
import { ChevronLeft, Search, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { HELP_ENTRIES } from "../../../core/consts/help-entry.const.ts";
import { HELP_PAGES } from "../../../core/consts/help.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EHelpKind } from "../../../core/enums/help-kind.enum.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { useHelpStore } from "../../../state/help.state.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import HelpBlocks from "../help-blocks/HelpBlocks.tsx";
import HelpFound from "../help-found/HelpFound.tsx";
import HelpFrame from "../help-frame/HelpFrame.tsx";
import HelpLesson from "../help-lesson/HelpLesson.tsx";
import HelpLists from "../help-lists/HelpLists.tsx";



/**
 * @description
 * What the panel of the help shows: the lists of all there is, with a search over them, or what is read of it.
 *
 * - It has the focus once it is asked for, on the search, and on its title as something else is read in it. One that was open as the editor was left does not take it.
 * - Escape empties the search, goes back to the lists, and from there to the canvas, a step at a time.
 *
 * @returns The rendered help
 */
function HelpView(): JSX.Element {
  const id = useHelpStore(state => state.entry);
  const query = useHelpStore(state => state.query);
  const pointed = useHelpStore(state => state.pointed);
  const isAsked = useHelpStore(state => state.isAsked);
  const { close, read, search, settle } = useHelpStore.getState();
  const searchRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const entry = HELP_ENTRIES.find(one => one.id === id) ?? null;
  const isQuestion = entry?.kind === EHelpKind.QUESTION;

  useEffect(() => {
    if (isAsked) {
      (searchRef.current ?? titleRef.current)?.focus({ preventScroll: true });
      settle();
    }
  }, [isAsked, settle, id]);

  /**
   * @description
   * Close the panel, and give the canvas the keys
   */
  const onClose = (): void => {
    close();
    findCanvas()?.focus({ preventScroll: true });
  };

  /**
   * @description
   * Go back a step with Escape
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.nativeEvent.isComposing || event.defaultPrevented) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (query !== "") {
      search("");
    }
    else if (entry !== null) {
      read(null);
    }
    else {
      findCanvas()?.focus({ preventScroll: true });
    }
  };

  return (
    <aside aria-label={t("common.help")} data-area="help" className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <div className="flex h-8 shrink-0 items-center gap-1 border-b px-1.5">
        {entry !== null && (
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("help.back")} onClick={() => read(null)} />}>
              <ChevronLeft className="rtl:-scale-x-100" />
            </TooltipTrigger>
            <TooltipContent>{t("help.back")}</TooltipContent>
          </Tooltip>
        )}

        <h2 ref={titleRef} tabIndex={-1} className={entry === null ? "min-w-0 flex-1 truncate ps-1.5 text-sm font-semibold outline-none" : "min-w-0 flex-1 truncate text-sm font-semibold outline-none"}>
          {entry === null ? t("common.help") : isQuestion ? t("help.questions") : entry.title}
        </h2>

        <Tooltip>
          <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("help.close")} onClick={onClose} />}>
            <X />
          </TooltipTrigger>
          <TooltipContent>
            {t("help.close")}
            <CommandKeys command={ECommand.HELP} />
          </TooltipContent>
        </Tooltip>
      </div>

      {entry === null && (
        <>
          <div data-area-start="" className="relative mx-3 my-2.5 shrink-0">
            <Search aria-hidden="true" className="pointer-events-none absolute inset-s-2 top-1.5 size-4 text-muted-foreground" />
            <Input ref={searchRef} type="search" aria-label={t("help.search")} placeholder={t("help.search")} className="w-full ps-8" value={query} onChange={event => search(event.target.value)} />
          </div>

          <div tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto border-t outline-none">{query.trim() === "" ? <HelpLists /> : <HelpFound />}</div>
        </>
      )}

      {entry?.kind === EHelpKind.TUTORIAL && <HelpLesson key={entry.id} entry={entry} />}

      {entry !== null && entry.kind !== EHelpKind.TUTORIAL && (
        <div key={entry.id} tabIndex={-1} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-4 pt-4 pb-5 outline-none">
          {isQuestion && <h3 className="text-base font-semibold text-pretty">{entry.title}</h3>}
          <HelpBlocks blocks={HELP_PAGES[entry.id]?.[0]?.blocks ?? []} />
        </div>
      )}

      {pointed !== null && <HelpFrame target={pointed} />}
    </aside>
  );
}

export default HelpView;
