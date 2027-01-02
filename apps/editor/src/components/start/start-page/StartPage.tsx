import type { JSX } from "react";

import { t } from "@satd/language";
import { CircleQuestionMark, FileInput, FilePlus, FolderOpen, Route } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SAVED_PART, TEMPLATES_PART } from "../../../core/consts/part.const.ts";
import { TARGET_CHOICES } from "../../../core/consts/target.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { startTour } from "../../../core/setup/start.helper.ts";
import { beginEmpty } from "../../../core/start/leave.helper.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Button } from "../../ui/button.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import StartButton from "../start-button/StartButton.tsx";
import StartRecent from "../start-recent/StartRecent.tsx";



/**
 * @description
 * What tells the two pages apart
 */
const [START, SAVED] = ["start", "saved"];

/**
 * @description
 * The start page, which a new tab shows in place of a project: where a project is begun. It is a page in the tab and no window over the editor,
 * so whatever else there is stays at hand.
 *
 * - An empty project is what Enter begins, with what the settings say a new one has.
 * - A file is opened and a script imported from here as from anywhere else, and what is dropped or pasted begins the project too.
 * - Under that are the projects the browser keeps, to go on with, and the templates.
 * - What the user saved for every project is on a page of its own beside it.
 *
 * @returns The rendered page
 */
function StartPage(): JSX.Element {
  const target = useExportStore(state => state.settings.pawn.target);
  const { width, height } = useViewStore(state => state.screen);
  const open = useCommand(ECommand.OPEN_FILE);
  const bringIn = useCommand(ECommand.IMPORT_PAWN);
  const help = useCommand(ECommand.HELP);
  const [isSaved, setIsSaved] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  // As the page shows, and not as one comes back to this side of it: the focus is on what was pressed for that.
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  return (
    <main data-area="start" aria-label={t("start.start")} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-290 flex-col gap-7 px-8 pt-6 pb-8 max-sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToggleGroup aria-label={t("start.whatIsShown")} className="h-7" value={[isSaved ? SAVED : START]} onValueChange={([pressed]) => pressed !== undefined && setIsSaved(pressed === SAVED)}>
            <ToggleGroupItem value={START} className="px-4">{t("start.start")}</ToggleGroupItem>
            <ToggleGroupItem value={SAVED} className="px-4">{t("start.saved")}</ToggleGroupItem>
          </ToggleGroup>

          <div className="flex items-center gap-1">
            <Button variant="ghost" onClick={() => void startTour()}>
              <Route />
              {t("firstSteps.takeTheTour")}
            </Button>

            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" aria-pressed={help.active === true} data-command={ECommand.HELP} onClick={help.run} />}>
                <CircleQuestionMark />
                {t("common.help")}
              </TooltipTrigger>
              <TooltipContent>
                {t("common.help")}
                <CommandKeys command={ECommand.HELP} />
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {isSaved
          ? <LoadedPart part={SAVED_PART} what={t("start.whatYouSaved")} props={{}} />
          : (
              <>
                <section aria-label={t("common.newProject")} className="grid grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))] gap-3">
                  <StartButton ref={ref} icon={FilePlus} title={t("start.emptyProject")} note={t("start.forServerSize", { server: TARGET_CHOICES.find(({ value }) => value === target)?.label ?? "", width, height })} keys="↩" isFirst onClick={beginEmpty} />
                  <StartButton icon={FolderOpen} title={t("start.openAFile")} note={t("start.orDropItAnywhereHere")} keys={open.shortcut} onClick={open.run} />
                  <StartButton icon={FileInput} title={t("start.importPawnCode")} note={t("start.theTextdrawsOfAScript")} keys={bringIn.shortcut} onClick={bringIn.run} />
                </section>

                <StartRecent />

                <LoadedPart part={TEMPLATES_PART} what={t("start.theTemplates")} props={{}} />
              </>
            )}
      </div>
    </main>
  );
}

export default StartPage;
