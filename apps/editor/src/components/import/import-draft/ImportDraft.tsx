import type { JSX } from "react";

import { IMPORT_FIELD } from "../../../core/consts/import.const.ts";
import { useImportStore } from "../../../state/import.state.ts";
import CodeDraft from "../../generic/code-draft/CodeDraft.tsx";



/**
 * @description
 * What stands in the import dialog while what it holds is on its way: the field alone, which takes the code that is typed or pasted until then
 *
 * @returns The rendered field
 */
function ImportDraft(): JSX.Element {
  const source = useImportStore(state => state.source);
  const caret = useImportStore(state => state.caret);

  return <CodeDraft {...IMPORT_FIELD} source={source} caret={caret} onChange={useImportStore.getState().edit} />;
}

export default ImportDraft;
