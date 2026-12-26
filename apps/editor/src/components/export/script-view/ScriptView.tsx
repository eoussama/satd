import type { JSX } from "react";

import type { IScriptFieldProps } from "../../../core/types/props/script-field.props.type.ts";

import { createElement } from "react";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import LoadFailure from "../../generic/load-failure/LoadFailure.tsx";



/**
 * @description
 * Load the field, with the editor of code it is made with
 *
 * @returns A promise that settles with the field
 */
const loadField = async (): Promise<typeof import("../script-field/ScriptField.tsx")> => import("../script-field/ScriptField.tsx");

/**
 * @description
 * The exported code and what could not be written of it, on the editor of code the text of a document has. What it is made with is loaded the first time.
 *
 * @param props - The script field props
 * @returns The rendered code
 */
function ScriptView(props: IScriptFieldProps): JSX.Element {
  const { component, failed, retry } = useLoadedComponent(loadField);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-stage">
      {component !== null && createElement(component, props)}
      {component === null && failed && <LoadFailure what="The code" onRetry={retry} />}
    </div>
  );
}

export default ScriptView;
