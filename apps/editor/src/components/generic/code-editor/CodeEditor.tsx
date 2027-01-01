import type { JSX } from "react";

import type { ICodeEditorProps } from "../../../core/types/props/code-editor.props.type.ts";

import { t } from "@satd/language";
import { CODE_PART } from "../../../core/consts/part.const.ts";
import CodeDraft from "../code-draft/CodeDraft.tsx";
import LoadedPart from "../loaded-part/LoadedPart.tsx";



/**
 * @description
 * A field Pawn code is pasted or typed in, in colors and with the number of each line, on the editor of code the text of a document has.
 * Lines something is said of are marked, and some of its lines can be lit, which also brings them into view.
 * It takes the focus as it opens. What it is made with is loaded the first time, and what is typed until that is there goes on in it.
 *
 * @param props - The code editor props
 * @returns The rendered field
 */
function CodeEditor(props: ICodeEditorProps): JSX.Element {
  const { marks: _marks, range: _range, ...given } = props;

  return (
    <div dir="ltr" className="flex min-h-0 flex-1 flex-col bg-stage">
      <LoadedPart part={CODE_PART} what={t("generic.codeEditor.theField")} props={props} standIn={<CodeDraft {...given} />} />
    </div>
  );
}

export default CodeEditor;
