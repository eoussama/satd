import type { JSX } from "react";

import type { IScriptFieldProps } from "../../../core/types/props/script-field.props.type.ts";

import { t } from "@satd/language";
import { SCRIPT_PART } from "../../../core/consts/part.const.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";



/**
 * @description
 * The exported code and what could not be written of it, on the editor of code the text of a document has. What it is made with is loaded the first time.
 *
 * @param props - The script field props
 * @returns The rendered code
 */
function ScriptView(props: IScriptFieldProps): JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-stage">
      <LoadedPart part={SCRIPT_PART} what={t("export.scriptView.theCode")} props={props} />
    </div>
  );
}

export default ScriptView;
