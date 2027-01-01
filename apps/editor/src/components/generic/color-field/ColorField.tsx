import type { JSX } from "react";

import type { IColorFieldProps } from "../../../core/types/props/color-field.props.type.ts";
import type { IColorNames } from "../../../core/types/props/color-input.props.type.ts";
import type { TGoalMaker } from "../../../core/types/sample.type.ts";

import { t } from "@satd/language";
import { getNamedColor } from "@satd/model";
import { useRef } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { PICKER_START } from "../../../core/consts/color.const.ts";
import { COLORS_PART } from "../../../core/consts/part.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { readNamed, writeNamed } from "../../../core/palette/name.helper.ts";
import { getBesideOffset } from "../../../core/panel/beside.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { takeColorTool } from "../../../core/sample/tool.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { useAskedOpen } from "../../../hooks/asked-open.hook.ts";
import { useListedPalettes } from "../../../hooks/listed-palettes.hook.ts";
import { usePlainNames } from "../../../hooks/plain-names.hook.ts";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ColorInput from "../color-input/ColorInput.tsx";
import LoadedPart from "../loaded-part/LoadedPart.tsx";



/**
 * @description
 * A field for a color: a swatch that opens the picker, and the color as it is written, to be typed over.
 * Colors that differ show as Mixed, with a swatch that says so, and the picker then starts from white.
 * One that follows a color of a palette shows by the name of that, and its swatch is round.
 *
 * The picker of a field in a panel opens beside that, level with its row, and covers nothing of it.
 *
 * What is offered to take a color from the canvas does it for this field alone, or for the color of a palette that is changed there, and the picker is closed meanwhile.
 *
 * @param props - The color field props
 * @returns The rendered field
 */
function ColorField(props: IColorFieldProps): JSX.Element {
  const { title, action = t("generic.colorField.pickTheTitle", { title }), value, following, isSolid, asks = null, side = "inline-start", isStep = false, toGoal, onSet, onDragStart, onDrag, onDragEnd } = props;
  const { open, setOpen, triggerRef, findFocus } = useAskedOpen(asks);
  const isTakingRef = useRef(false);
  const listed = useListedPalettes();
  const plain = usePlainNames();
  const palettes = following === undefined ? [] : listed.map(({ palette }) => palette);
  const mixed = isMixed(value);
  const named = mixed ? null : following?.named ?? null;
  const own = listed.filter(({ isUsed }) => isUsed).map(({ palette }) => palette);
  const name = named === null ? null : writeNamed(own, named, plain);
  // What it follows can be dragged at this moment, which the color itself hears of once that is over.
  const shown = mixed ? null : (named === null ? null : getNamedColor(own, named)) ?? value;
  const names: IColorNames | undefined = following === undefined
    ? undefined
    : { named, name, read: text => readNamed(text, palettes, named), onFollow: following.follow, hasAny: palettes.length > 0 };

  /**
   * @description
   * Take a color from the canvas for this field, or for a color of a palette. The picker closes, so that it covers nothing of the canvas, and gives that the keys:
   * the swatch would open it again with the Enter that takes the color. It has them again once a color was taken, or none is.
   *
   * @param toMeant - Tells what the color is for
   */
  const onTake = (toMeant: TGoalMaker): void => {
    isTakingRef.current = true;
    setOpen(false);
    takeColorTool(toMeant(triggerRef.current));
  };

  /**
   * @description
   * Tell what has the keys once the picker is closed
   *
   * @returns The canvas while a color is taken from it, or what the picker was opened from
   */
  const findKeys = (): HTMLElement | boolean => {
    const isTaking = isTakingRef.current;

    isTakingRef.current = false;

    return isTaking ? findCanvas() ?? false : findFocus();
  };

  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-1.5" data-slot="color-field">
      <Popover open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger
            render={(
              <PopoverTrigger
                ref={triggerRef}
                aria-label={action}
                className={cn("relative size-6 shrink-0 overflow-hidden rounded-md border border-input bg-checker transition-colors hover:border-muted-foreground focus-frame data-popup-open:border-ring", name !== null && "rounded-full")}
              />
            )}
          >
            <span
              data-mixed={mixed ? "" : undefined}
              className={cn("absolute inset-0", mixed && "bg-[repeating-linear-gradient(135deg,var(--wire)_0_2px,transparent_2px_5px)]")}
              style={shown === null ? undefined : { backgroundColor: toCssColor(shown) }}
            />
          </TooltipTrigger>

          <TooltipContent align="start" className="h-auto min-h-6 py-0.75 wrap-anywhere whitespace-normal">{action}</TooltipContent>
        </Tooltip>

        <PopoverContent aria-label={title} data-steps={isStep ? "" : undefined} initialFocus={findFirstFocus} finalFocus={findKeys} side={side} align="start" sideOffset={({ positioner, side: now }) => side === "inline-start" ? getBesideOffset(triggerRef.current, positioner.width, now) : 12}>
          <LoadedPart
            part={COLORS_PART}
            what={t("generic.colorField.theColors")}
            props={{
              color: mixed ? PICKER_START : value,
              isMixed: mixed,
              following,
              isSolid,
              onStart: onDragStart,
              onChange: onDrag,
              onEnd: onDragEnd,
              onPick: onSet,
              toGoal,
              onTake,
            }}
          />
        </PopoverContent>
      </Popover>

      <ColorInput title={title} value={value} names={names} onSet={onSet} />
    </div>
  );
}

export default ColorField;
