import type { JSX } from "react";

import type { THelpBlock } from "../../../core/types/help.type.ts";
import type { IHelpBlocksProps } from "../../../core/types/props/help-blocks.props.type.ts";

import { t } from "@satd/language";
import { ExternalLink, Lightbulb, MousePointerClick } from "lucide-react";
import { FORMAT_URL } from "../../../core/consts/about.const.ts";
import { EHelpAct } from "../../../core/enums/help-act.enum.ts";
import { EHelpBlock } from "../../../core/enums/help-block.enum.ts";
import { HELP_ACTS } from "../../../core/help/act.helper.ts";
import { pointAt } from "../../../core/help/point.helper.ts";
import WebLink from "../../generic/web-link/WebLink.tsx";
import { Button } from "../../ui/button.tsx";
import HelpText from "../help-text/HelpText.tsx";



/**
 * @description
 * Show a part of a page
 *
 * @param block - The part
 * @returns What shows of it
 */
function toNode(block: THelpBlock): JSX.Element {
  switch (block.kind) {
    case EHelpBlock.SAY:
      return <p className="text-sm leading-5.5 text-pretty"><HelpText text={block.text} /></p>;

    case EHelpBlock.LIST:
      return (
        <ol className="flex flex-col gap-2.5">
          {block.items.map((item, index) => (
            <li key={item} className="flex gap-2.5 text-sm leading-5.5">
              <span aria-hidden="true" className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">{index + 1}</span>
              <span className="min-w-0 flex-1 text-pretty"><HelpText text={item} /></span>
            </li>
          ))}
        </ol>
      );

    case EHelpBlock.NOTE:
      return (
        <p className="flex gap-2.5 rounded-md bg-muted px-3 py-2.5 text-xs leading-4.5">
          <Lightbulb aria-hidden="true" className="mt-px size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 text-pretty"><HelpText text={block.text} /></span>
        </p>
      );

    case EHelpBlock.CODE:
      return <pre dir="ltr" tabIndex={0} className="overflow-x-auto rounded-md border bg-stage px-2.5 py-2 text-left font-mono text-[0.6875rem] leading-4.5 select-text focus-frame">{block.code}</pre>;

    case EHelpBlock.SHOW:
      return (
        <Button variant="outline" size="sm" className="self-start" onClick={() => pointAt(block.target)}>
          <MousePointerClick />
          {t("help.showMeWhere")}
        </Button>
      );

    case EHelpBlock.ACT:
      return block.act === EHelpAct.REFERENCE
        ? (
            <WebLink href={FORMAT_URL} className="inline-flex items-center gap-1 self-start rounded-sm text-sm underline underline-offset-3 focus-frame">
              {t("help.readAllOfItInEnglish")}
              <ExternalLink aria-hidden="true" className="size-3.5" />
            </WebLink>
          )
        : <Button variant="outline" size="sm" className="self-start" onClick={HELP_ACTS[block.act].run}>{HELP_ACTS[block.act].title}</Button>;
  }
}

/**
 * @description
 * What is on a page of the help: paragraphs, what is to be done one after the other, code, and the buttons that show where something is and that do something
 *
 * @param props - The help blocks props
 * @returns The rendered page
 */
function HelpBlocks(props: IHelpBlocksProps): JSX.Element {
  return <>{props.blocks.map(block => <div key={JSON.stringify(block)} className="contents">{toNode(block)}</div>)}</>;
}

export default HelpBlocks;
