import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { ICopySettingsProps } from "../../../core/types/props/copy-settings.props.type.ts";

import { t } from "@satd/language";
import { Undo2 } from "lucide-react";
import { useRef } from "react";
import { explainUngiven, listCopyTargets, LOCKED_REASON, takeBackGiven } from "../../../core/prefab/given.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import PropertyRow from "../../properties/property-row/PropertyRow.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PrefabSettingField from "../prefab-setting-field/PrefabSettingField.tsx";



/**
 * @description
 * The settings of a prefab on a copy of it, or on several that take every change together: each with the value the copy has, and the button that has it take the one of the prefab again
 * once it was given one of its own. There is always room for that button, so that no field gets narrower under the pointer as it is changed.
 *
 * Nothing can be set on a copy that is not as the prefab is now, which the section says over them, and on one all of which is locked, which is said here.
 *
 * @param props - The copy settings props
 * @returns The rendered rows, or null where the prefab has no settings, or the copies are of several
 */
function CopySettings(props: ICopySettingsProps): TNullable<JSX.Element> {
  const { copies } = props;
  const ref = useRef<HTMLFieldSetElement>(null);
  const document = useSettledDocument(state => state.history.present.state);
  const locked = useSettledDocument(state => state.locked);
  const targets = listCopyTargets(document, copies);
  const problem = explainUngiven(document, locked, copies);

  if (targets.length === 0) {
    return null;
  }

  return (
    <>
      <fieldset ref={ref} tabIndex={-1} disabled={problem !== null} data-slot="copy-settings" aria-label={t("prefabs.settingsOfThePrefab")} className="flex min-w-0 flex-col gap-1.5 rounded-md focus-frame disabled:pointer-events-none disabled:opacity-50 disabled:**:disabled:opacity-100">
        {targets.map((target) => {
          const { isGiven, setting: { id, name } } = target;

          return (
            <PropertyRow key={id} label={name}>
              <PrefabSettingField target={target} />

              <Tooltip>
                <TooltipTrigger
                  render={(
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("prefabs.copySettings.putBackName", { name })}
                      className={cn(!isGiven && "invisible")}
                      onClick={() => {
                        // The button goes with what it put back, and the focus would go with it.
                        ref.current?.focus();
                        takeBackGiven(copies, id);
                      }}
                    />
                  )}
                >
                  <Undo2 className="size-3.5" />
                </TooltipTrigger>

                <TooltipContent align="end">{t("prefabs.putItBackAsThePrefabHas")}</TooltipContent>
              </Tooltip>
            </PropertyRow>
          );
        })}
      </fieldset>

      {problem === LOCKED_REASON && <p className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">{t("prefabs.itIsLockedUnlockItToChange")}</p>}
    </>
  );
}

export default CopySettings;
