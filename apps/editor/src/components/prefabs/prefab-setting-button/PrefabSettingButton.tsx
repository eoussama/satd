import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPrefabSettingButtonProps } from "../../../core/types/props/prefab-setting-button.props.type.ts";

import { EMemberKind, getSettingKind } from "@satd/model";
import { SlidersHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { SETTING_WORDS } from "../../../core/consts/setting-words.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { getBesideOffset } from "../../../core/panel/beside.helper.ts";
import { readTaken } from "../../../core/prefab/setting.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { Button } from "../../ui/button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PrefabSettingPage from "../prefab-setting-page/PrefabSettingPage.tsx";



/**
 * @description
 * The button at the end of a color, a text or a number of a prefab that lets each copy have its own, on the tab of the prefab and nowhere else.
 * It is blue where there is a setting already, and opens what that is called and how often it is used.
 *
 * @param props - The prefab setting button props
 * @returns The rendered button, or null where nothing there can be a setting, as in a project that is no prefab
 */
function PrefabSettingButton(props: IPrefabSettingButtonProps): TNullable<JSX.Element> {
  const { title, toPlaces } = props;
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const isPrefab = useProjectStore(state => state.prefab !== null);
  const document = useSettledDocument(state => state.history.present.state);
  const places = isPrefab ? toPlaces(document) : [];
  const [place] = places;
  const member = [...place?.kind === EMemberKind.GROUP ? document.groups : document.textdraws].find(({ id }) => id === place?.id);
  const kind = place === undefined || member === undefined ? null : getSettingKind(member, place.field);

  if (kind === null) {
    return null;
  }

  const taken = readTaken(document, places);
  const words = taken === null ? SETTING_WORDS[kind].offer : SETTING_WORDS[kind].taken;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={(
            <PopoverTrigger
              ref={ref}
              render={(
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${words}: ${taken?.name ?? title}`}
                  data-slot="setting-button"
                  data-taken={taken === null ? undefined : taken.id}
                  className={cn("shrink-0", taken === null ? "text-muted-foreground" : "text-primary not-data-disabled:hover:text-primary aria-expanded:text-primary")}
                />
              )}
            />
          )}
        >
          <SlidersHorizontal />
        </TooltipTrigger>

        <TooltipContent align="end">{words}</TooltipContent>
      </Tooltip>

      <PopoverContent aria-label={words} data-steps="" initialFocus={findFirstFocus} side="inline-start" align="start" sideOffset={({ positioner, side }) => getBesideOffset(ref.current, positioner.width, side)}>
        <PrefabSettingPage key={taken?.id ?? ""} places={places} kind={kind} taken={taken} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export default PrefabSettingButton;
