import type { CSSProperties, JSX, KeyboardEvent } from "react";

import type { ICodeMark } from "../../../core/types/code.type.ts";
import type { ICodeViewProps } from "../../../core/types/props/code-view.props.type.ts";

import { useLayoutEffect, useMemo, useRef } from "react";

import { groupMarks } from "../../../core/code/note.helper.ts";
import { CODE_LINE_HEIGHT, CODE_PADDING } from "../../../core/consts/code.const.ts";
import CodeBlock from "../code-block/CodeBlock.tsx";



/**
 * @description
 * The marks of lines nothing is said of. They are the very same ones each time, so that a block that has none renders once.
 */
const NO_MARKS: ReadonlyArray<ICodeMark> = [];

/**
 * @description
 * Pawn code to read, in colors, with the number of each line before it and a mark beside the lines something is said of.
 * It can be selected like any text, with the keyboard too: the shortcut that selects everything selects the code alone.
 * Some of its lines can be lit, which also brings them into view.
 * What lies over the code, such as the field it is typed in, scrolls with it.
 *
 * @param props - The code view props
 * @returns The rendered code
 */
function CodeView(props: ICodeViewProps): JSX.Element {
  const { label, code, marks = NO_MARKS, range = null, children } = props;
  const viewRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => groupMarks(marks), [marks]);
  const digits = String(code.starts.length).length;

  useLayoutEffect(() => {
    const view = viewRef.current;

    if (view === null || range === null) {
      return;
    }

    const top = CODE_PADDING + range.start * CODE_LINE_HEIGHT;
    const bottom = CODE_PADDING + range.end * CODE_LINE_HEIGHT;

    // Lines that show already stay where they are. Others are brought to the upper part of the view, with some of what is before them.
    if (top < view.scrollTop || bottom > view.scrollTop + view.clientHeight) {
      view.scrollTop = Math.max(0, top - view.clientHeight / 4);
    }
  }, [range]);

  /**
   * @description
   * Select the code, and nothing else of the page, with the shortcut that selects everything.
   * A field that lies over the code selects what it holds by itself.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "a" && (event.ctrlKey || event.metaKey) && event.target === viewRef.current && linesRef.current !== null) {
      event.preventDefault();
      window.getSelection()?.selectAllChildren(linesRef.current);
    }
  };

  return (
    <div
      ref={viewRef}
      role="region"
      aria-label={label}
      tabIndex={children === undefined ? 0 : -1}
      data-slot="code-view"
      className="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-stage font-mono text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset"
      style={{ "--code-gutter": `calc(${digits}ch + 3rem)`, "lineHeight": `${CODE_LINE_HEIGHT}px`, "tabSize": 4 } as CSSProperties}
      onKeyDown={onKeyDown}
    >
      {/* A field has a line more than the code when the code ends with the end of a line: the one that is typed on next.
          Without the room for it the field would scroll in itself, and come off the code under it. */}
      <div className="relative min-h-full w-max min-w-full" style={{ paddingTop: CODE_PADDING, paddingBottom: CODE_PADDING + (children === undefined ? 0 : CODE_LINE_HEIGHT) }}>
        {range !== null && (
          <div
            data-slot="code-range"
            className="absolute inset-x-0 bg-primary/20"
            style={{ top: CODE_PADDING + range.start * CODE_LINE_HEIGHT, height: (range.end - range.start) * CODE_LINE_HEIGHT }}
          />
        )}

        <div ref={linesRef}>
          {code.blocks.map(block => <CodeBlock key={block.line} source={code.source} block={block} marks={groups.get(block.line) ?? NO_MARKS} />)}
        </div>

        {children}
      </div>
    </div>
  );
}

export default CodeView;
