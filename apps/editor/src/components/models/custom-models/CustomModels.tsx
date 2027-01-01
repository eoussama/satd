import type { JSX } from "react";

import { t } from "@satd/language";
import { useEffect } from "react";
import { requestModelNames } from "../../../core/model/name.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import CustomForm from "../custom-form/CustomForm.tsx";
import CustomRow from "../custom-row/CustomRow.tsx";



/**
 * @description
 * The custom models of the project, with what is missing or wrong with any, over the form that adds one or gives one its files,
 * as whoever opened the dialog they are in asked for. The list scrolls by itself, and both do where the window is too low
 * for the form and a row of it.
 *
 * @returns The rendered list and form
 */
function CustomModels(): JSX.Element {
  const customs = useCustomStore(state => state.customs);
  const giving = useDialogStore(state => state.giving);
  const { openCustoms } = useDialogStore.getState();
  const entry = customs.find(custom => custom.model === giving) ?? null;

  // What a model is based on is called by its name, which only the user's game has for most objects.
  useEffect(requestModelNames, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="min-h-15 flex-1 overflow-y-auto border-b px-4">
        {customs.length === 0
          ? <p className="py-5 text-center text-xs text-muted-foreground">{t("models.thisProjectHasNone")}</p>
          : (
              <ul aria-label={t("models.customModels.customModels")} className="flex flex-col divide-y">
                {customs.map(custom => <CustomRow key={custom.model} entry={custom} onGive={() => openCustoms(custom.model)} />)}
              </ul>
            )}
      </div>

      <div className="shrink-0 bg-panel p-4">
        {/* It is made anew for another model, with what is known of that one filled in. */}
        <CustomForm key={entry?.model ?? "new"} entry={entry} onDone={() => openCustoms()} />
      </div>
    </div>
  );
}

export default CustomModels;
