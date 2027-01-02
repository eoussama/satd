import type { JSX } from "react";

import { t } from "@satd/language";
import { CircleQuestionMark } from "lucide-react";
import { HELP_PAGES } from "../../../core/consts/help.const.ts";
import { EHelpKind } from "../../../core/enums/help-kind.enum.ts";
import { findHelp } from "../../../core/help/search.helper.ts";
import { useHelpStore } from "../../../state/help.state.ts";
import HelpBlocks from "../help-blocks/HelpBlocks.tsx";
import HelpItem from "../help-item/HelpItem.tsx";



/**
 * @description
 * What was found in the help. Where the first is a question, its answer shows at once.
 *
 * @returns The rendered list
 */
function HelpFound(): JSX.Element {
  const query = useHelpStore(state => state.query);
  const found = findHelp(query);
  const [first] = found;
  const answer = first?.kind === EHelpKind.QUESTION ? first : null;

  return (
    <div className="flex flex-col gap-2 px-2 pt-3 pb-4">
      <p role="status" className="px-2 text-xs text-pretty text-muted-foreground">{found.length === 0 ? t("help.nothingSaysQuery", { query: query.trim() }) : t("prefabs.countFound", { count: found.length })}</p>

      {answer !== null && (
        <section className="flex flex-col gap-3 rounded-lg border bg-background p-3">
          <h3 className="flex items-start gap-2.5 text-sm font-semibold text-pretty">
            <CircleQuestionMark aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            {answer.title}
          </h3>

          <HelpBlocks blocks={HELP_PAGES[answer.id]?.[0]?.blocks ?? []} />
        </section>
      )}

      <div className="flex flex-col">
        {found.filter(entry => entry !== answer).map(entry => <HelpItem key={entry.id} entry={entry} />)}
      </div>
    </div>
  );
}

export default HelpFound;
