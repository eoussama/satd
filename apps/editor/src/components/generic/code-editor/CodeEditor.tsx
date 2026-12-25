import type { ChangeEvent, JSX } from "react";

import type { ICodeEditorProps } from "../../../core/types/props/code-editor.props.type.ts";

import { useMemo } from "react";
import { createCode } from "../../../core/code/code.helper.ts";
import { CODE_PADDING } from "../../../core/consts/code.const.ts";
import CodeView from "../code-view/CodeView.tsx";



/**
 * @description
 * A field Pawn code is pasted or typed in, in colors and with the number of each line. The colors are those of the view of code:
 * the field lies right over it, letter over letter, and shows its caret and what is selected in it, and no letter of its own.
 * A dialog that holds it gives it the focus as it opens.
 *
 * @param props - The code editor props
 * @returns The rendered field
 */
function CodeEditor(props: ICodeEditorProps): JSX.Element {
  const { label, placeholder, source, marks, range, onChange } = props;
  const code = useMemo(() => createCode(source), [source]);

  return (
    <CodeView label={`${label}, line by line`} code={code} marks={marks} range={range}>
      <textarea
        data-first-focus
        aria-label={label}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        wrap="off"
        value={source}
        className="absolute inset-y-0 right-0 left-(--code-gutter) resize-none overflow-hidden bg-transparent pr-4 whitespace-pre text-transparent caret-foreground outline-none placeholder:text-muted-foreground"
        style={{ paddingBlock: CODE_PADDING, font: "inherit", tabSize: "inherit" }}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
      />
    </CodeView>
  );
}

export default CodeEditor;
