import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { TCodeTone } from "../../../core/enums/code-tone.enum.ts";
import type { ICodeBlockProps } from "../../../core/types/props/code-block.props.type.ts";

import { memo } from "react";
import { toPieces, toShownText } from "../../../core/code/code.helper.ts";
import { CODE_LINE_HEIGHT, CODE_MARGIN } from "../../../core/consts/code.const.ts";
import { ECodeTone } from "../../../core/enums/code-tone.enum.ts";
import { useNear } from "../../../hooks/near.hook.ts";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";



/**
 * @description
 * The color of each kind of piece
 */
const COLORS: Readonly<Record<TCodeTone, string>> = {
  [ECodeTone.COMMENT]: "text-code-comment",
  [ECodeTone.KEYWORD]: "text-code-keyword",
  [ECodeTone.FUNCTION]: "text-code-function",
  [ECodeTone.CONSTANT]: "text-code-constant",
  [ECodeTone.TAG]: "text-code-tag",
  [ECodeTone.NUMBER]: "text-code-number",
  [ECodeTone.STRING]: "text-code-string",
};

/**
 * @description
 * Find the view a block of code scrolls in
 *
 * @param element - The block
 * @returns The view, or null when the block is in none
 */
function findView(element: Element): TNullable<Element> {
  return element.closest("[data-slot=code-view]");
}

/**
 * @description
 * Some lines of code, with their numbers and their marks before them. The numbers stay in place as long lines are scrolled,
 * and are not selected with the code. The lines are plain text until they come near the view, and are given their colors then:
 * all of a script can be selected and searched from the start, and only what is looked at is taken apart. The marks are added then too.
 * The block renders again only when it is another one or has other marks, and not when some of the code is lit.
 *
 * @param props - The code block props
 * @returns The rendered lines
 */
function CodeBlock(props: ICodeBlockProps): JSX.Element {
  const { source, block, marks } = props;
  const [ref, near] = useNear<HTMLDivElement>(findView, CODE_MARGIN, block.line === 0);
  const numbers = Array.from({ length: block.count }, (_, index) => block.line + index + 1).join("\n");

  return (
    <div ref={ref} data-slot="code-block" className="relative flex" style={{ height: block.count * CODE_LINE_HEIGHT }}>
      <div aria-hidden="true" className="sticky left-0 z-10 w-(--code-gutter) shrink-0 bg-stage pr-4 text-right whitespace-pre text-muted-foreground/70 tabular-nums select-none">
        {numbers}

        {near && marks.map(mark => (
          <span key={mark.line} title={mark.title} data-slot="code-mark" className="absolute left-1.5 flex items-center" style={{ top: (mark.line - block.line) * CODE_LINE_HEIGHT, height: CODE_LINE_HEIGHT }}>
            <IssueMark severity={mark.severity} />
          </span>
        ))}
      </div>

      <pre className="relative cursor-text pr-4">
        {near
          // The pieces of a block are told apart by where they are in it, and are made anew when the code changes.
          // eslint-disable-next-line react/no-array-index-key
          ? toPieces(source, block).map(({ text, tone }, index) => tone === null ? text : <span key={index} className={COLORS[tone]}>{text}</span>)
          : toShownText(source, block.start, block.end)}
      </pre>
    </div>
  );
}

export default memo(CodeBlock);
