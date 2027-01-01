import type { JSX } from "react";

import type { ICodeLineProps } from "../../../core/types/props/code-line.props.type.ts";

import { Copy } from "lucide-react";
import { copyText } from "../../../core/clipboard/text.helper.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A line of Pawn code among words, with a button that copies it. It can be selected and copied by hand too.
 *
 * @param props - The code line props
 * @returns The rendered line
 */
function CodeLine(props: ICodeLineProps): JSX.Element {
  const { code, label, said } = props;

  return (
    <span dir="ltr" className="inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-md bg-panel pl-2 text-foreground">
      <code className="min-w-0 cursor-text font-mono text-xs break-all select-text">{code}</code>

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} onClick={() => void copyText(code, said)} />}>
          <Copy className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent side="top">{label}</TooltipContent>
      </Tooltip>
    </span>
  );
}

export default CodeLine;
