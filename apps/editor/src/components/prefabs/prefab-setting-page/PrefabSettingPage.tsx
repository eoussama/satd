import type { JSX } from "react";

import type { IPrefabSettingPageProps } from "../../../core/types/props/prefab-setting-page.props.type.ts";

import { t } from "@satd/language";
import { EPieceValue } from "@satd/model";
import { Unlink } from "lucide-react";
import { useState } from "react";
import { SETTING_WORDS } from "../../../core/consts/setting-words.const.ts";
import { addSettingOn, describeTakers, letGoOn, listOthers, nameSetting, renameSetting, takeSettingOn } from "../../../core/prefab/setting.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import ColorDot from "../../palettes/color-dot/ColorDot.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PrefabSettingName from "../prefab-setting-name/PrefabSettingName.tsx";



/**
 * @description
 * What opens beside a color, a text or a number of a prefab to let each copy have its own: the name of the setting it becomes, or one there is that it takes as well,
 * so that one color reaches a text, a box and a bar. Of what takes one already it has the name to be typed over, in how many places it is used, and the way out of it,
 * which keeps the value, as it does for a color of a palette.
 *
 * @param props - The prefab setting page props
 * @returns The rendered page
 */
function PrefabSettingPage(props: IPrefabSettingPageProps): JSX.Element {
  const { places, kind, taken, onDone } = props;
  const document = useSettledDocument(state => state.history.present.state);
  const [fresh] = useState(() => nameSetting(document, places));
  const [typed, setTyped] = useState(fresh);
  const others = listOthers(document, kind, taken);
  const words = SETTING_WORDS[kind];
  const letGo = words.letGo(taken?.name ?? "");

  /**
   * @description
   * Make a setting of it under the name that was typed
   *
   * @param name - The name
   */
  const onAdd = (name: string): void => {
    if (addSettingOn(places, name)) {
      onDone();
    }
  };

  return (
    <div data-slot="setting-page" className="flex w-58 flex-col gap-2 text-xs">
      <h2 className="font-semibold text-pretty">{taken === null ? words.offer : words.taken}</h2>

      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="shrink-0 text-muted-foreground">{t("prefabs.prefabSettingPage.name")}</span>

        {taken === null
          ? (
              <>
                <PrefabSettingName title={t("prefabs.nameOfTheNewSetting")} name={fresh} onType={setTyped} onName={onAdd} />
                <Button size="sm" disabled={typed.trim() === ""} focusableWhenDisabled onClick={() => onAdd(typed)}>{t("prefabs.prefabSettingPage.add")}</Button>
              </>
            )
          : (
              <>
                <PrefabSettingName
                  key={taken.name}
                  title={t("prefabs.nameOfTheSetting")}
                  name={taken.name}
                  onName={(name, isLeft) => {
                    renameSetting(taken, name);

                    if (!isLeft) {
                      onDone();
                    }
                  }}
                />

                <Tooltip>
                  <TooltipTrigger
                    render={(
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={letGo}
                        className="-mx-1"
                        onClick={() => {
                          letGoOn(places, taken);
                          onDone();
                        }}
                      />
                    )}
                  >
                    <Unlink />
                  </TooltipTrigger>

                  <TooltipContent side="top" align="end" className="h-auto min-h-6 py-0.75 wrap-anywhere whitespace-normal">{letGo}</TooltipContent>
                </Tooltip>
              </>
            )}
      </div>

      {taken !== null && <span data-slot="setting-use" className="text-muted-foreground">{describeTakers(document, taken.id)}</span>}

      {others.length > 0 && (
        <div role="group" aria-label={t("prefabs.orUseAnExistingOne")} className="flex flex-col">
          <span aria-hidden="true" className="text-muted-foreground">{t("prefabs.orUseAnExistingOne")}</span>

          {/* It is as far to the edge as what is over it, and its ground reaches a little farther. */}
          <div className="-mx-1 mt-1 flex max-h-36 flex-col overflow-y-auto">
            {others.map(setting => (
              <button
                key={setting.id}
                type="button"
                tabIndex={0}
                className="flex h-6 shrink-0 items-center gap-1.5 rounded-md px-1 text-start focus-frame [--frame-offset:-2px] hover:bg-accent"
                onClick={() => {
                  takeSettingOn(places, setting);
                  onDone();
                }}
              >
                {setting.kind === EPieceValue.COLOR && <ColorDot color={Number(setting.value)} />}
                <span className="min-w-0 truncate">{setting.name}</span>
                {setting.kind !== EPieceValue.COLOR && <span className="min-w-0 flex-1 truncate text-muted-foreground">{setting.value}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default PrefabSettingPage;
