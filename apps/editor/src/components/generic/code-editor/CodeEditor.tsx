import type { JSX } from "react";

import type { ICodeEditorProps } from "../../../core/types/props/code-editor.props.type.ts";

import { createElement } from "react";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import LoadFailure from "../load-failure/LoadFailure.tsx";



/**
 * @description
 * Load the field, with the editor of code it is made with
 *
 * @returns A promise that settles with the field
 */
const loadField = async (): Promise<typeof import("../code-field/CodeField.tsx")> => import("../code-field/CodeField.tsx");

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
  const { component, failed, retry } = useLoadedComponent(loadField);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-stage">
      {component !== null && createElement(component, props)}
      {component === null && failed && <LoadFailure what="The field" onRetry={retry} />}
    </div>
  );
}

export default CodeEditor;
