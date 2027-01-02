import type { JSX, SubmitEvent } from "react";

import type { ITemplateViewProps } from "../../../core/types/props/template-view.props.type.ts";

import { t } from "@satd/language";
import { EFont } from "@satd/model";
import { readTemplate } from "@satd/template";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { TARGET_CHOICES } from "../../../core/consts/target.const.ts";
import { TEMPLATE_COLORS, TEMPLATE_WORDS } from "../../../core/consts/template.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { beginTemplate } from "../../../core/start/template.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import TemplatePicture from "../template-picture/TemplatePicture.tsx";



/**
 * @description
 * What the dialog of a template shows: a picture of its screen in the color that is chosen, what a gamemode calls for it, and beside them
 * what is chosen before a project begins with it, which is its name, its color and the server its code is for. All of it can be changed later as well.
 *
 * @param props - The template view props
 * @returns The rendered view
 */
function TemplateView(props: ITemplateViewProps): JSX.Element {
  const { template } = props;
  const { colors, functionName, id } = template;
  const words = TEMPLATE_WORDS[id];
  const [name, setName] = useState(words.title);
  const [color, setColor] = useState(colors[0]);
  const [target, setTarget] = useState(useSettingsStore.getState().settings.editor.server);
  const document = useMemo(() => readTemplate(template), [template]);
  const nameId = useId();
  const colorId = useId();
  const serverId = useId();
  const isShownRef = useRef(true);
  const sprites = document.textdraws.filter(({ font }) => font === EFont.SPRITE || font === EFont.PREVIEW).length;

  useEffect(() => {
    isShownRef.current = true;

    return () => {
      isShownRef.current = false;
    };
  }, []);

  /**
   * @description
   * Begin the project, unless the dialog is closed before what reads the template is there, and close it once the browser has the project.
   * Another one may be open by then, which stays.
   *
   * @param event - The form being sent, by the button or by Enter in the name
   */
  const onSubmit = (event: SubmitEvent): void => {
    const isOpen = (): boolean => useDialogStore.getState().dialog === EDialog.TEMPLATE;

    event.preventDefault();
    void beginTemplate(template, { name: name.trim() === "" ? words.title : name.trim(), color, target }, () => isShownRef.current && isOpen()).then(isBegun => isBegun && isOpen() && useDialogStore.getState().closeDialog());
  };

  return (
    <form className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_17rem] overflow-y-auto max-md:grid-cols-1" onSubmit={onSubmit}>
      <div className="flex flex-col border-e bg-stage max-md:border-e-0">
        <TemplatePicture template={template} color={color} label={t("start.nameAsItLooksInTheGame", { name: words.title })} isLarge />

        <div className="flex flex-col gap-1.5 border-t bg-panel px-4 py-3">
          <h3 className="text-xs font-semibold">{t("start.inYourGamemode")}</h3>
          <pre dir="ltr" className="overflow-x-auto rounded-md border bg-stage px-3 py-2 text-left font-mono text-xs leading-5 select-text">{`Show${functionName}(playerid);\nHide${functionName}(playerid);`}</pre>
          <p className="text-xs text-pretty text-muted-foreground">{t("start.bothComeWithTheTemplate")}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4 bg-panel p-4">
        <p className="text-xs text-pretty text-muted-foreground">{t("start.noteCountSprites", { note: words.note, count: document.textdraws.length, sprites })}</p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={nameId} className="text-xs font-medium">{t("common.name")}</label>
          <Input id={nameId} dir="auto" autoComplete="off" data-free-name="" value={name} onChange={event => setName(event.target.value)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <span id={colorId} className="text-xs font-medium">{t("common.color")}</span>
          <div role="group" aria-labelledby={colorId} className="flex gap-2">
            {colors.map(one => (
              <Tooltip key={one}>
                <TooltipTrigger
                  render={(
                    <button
                      type="button"
                      tabIndex={0}
                      aria-label={TEMPLATE_COLORS.get(one)}
                      aria-pressed={one === color}
                      className={cn("size-7 cursor-pointer rounded-full border border-input ring-offset-2 ring-offset-panel forced-color-adjust-none focus-frame", one === color && "ring-2 ring-primary")}
                      style={{ backgroundColor: toCssColor(one) }}
                      onClick={() => setColor(one)}
                    />
                  )}
                />
                <TooltipContent>{TEMPLATE_COLORS.get(one)}</TooltipContent>
              </Tooltip>
            ))}
          </div>
          <p className="text-xs text-pretty text-muted-foreground">{t("start.aPaletteComesWithIt")}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <span id={serverId} className="text-xs font-medium">{t("common.server")}</span>
          <ToggleGroup
            aria-labelledby={serverId}
            value={[target]}
            onValueChange={([pressed]) => {
              const picked = TARGET_CHOICES.find(({ value }) => value === pressed);

              if (picked !== undefined) {
                setTarget(picked.value);
              }
            }}
          >
            {TARGET_CHOICES.map(({ label, value }) => <ToggleGroupItem key={value} value={value}>{label}</ToggleGroupItem>)}
          </ToggleGroup>
        </div>

        <Button type="submit" className="mt-auto w-full">{t("start.useThisTemplate")}</Button>
      </div>
    </form>
  );
}

export default TemplateView;
