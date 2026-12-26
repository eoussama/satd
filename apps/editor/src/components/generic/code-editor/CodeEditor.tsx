import type { JSX } from "react";

import type { ICodeEditorProps } from "../../../core/types/props/code-editor.props.type.ts";

import { CODE_PART } from "../../../core/consts/part.const.ts";
import LoadedPart from "../loaded-part/LoadedPart.tsx";



/**
 * @description
 * A field Pawn code is pasted or typed in, in colors and with the number of each line, on the editor of code the text of a document has.
 * Lines something is said of are marked, and some of its lines can be lit, which also brings them into view.
 * It takes the focus as it opens. What it is made with is loaded the first time.
 *
 * @param props - The code editor props
 * @returns The rendered field
 */
function CodeEditor(props: ICodeEditorProps): JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-stage">
      <LoadedPart part={CODE_PART} what="The field" props={props} />
    </div>
  );
}

export default CodeEditor;
