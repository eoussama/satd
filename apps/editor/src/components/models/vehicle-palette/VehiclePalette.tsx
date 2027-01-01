import type { JSX, KeyboardEvent } from "react";

import type { IVehiclePaletteProps } from "../../../core/types/props/vehicle-palette.props.type.ts";

import { VEHICLE_COLORS } from "@satd/catalog";
import { t } from "@satd/language";
import { useRef, useState } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { NO_COLOR_HINT, NO_VEHICLE_COLOR } from "../../../core/consts/vehicle.const.ts";
import { formatVehicleColor, getVehicleColor, isLightColor, movePaletteColor, toPaletteNumber } from "../../../core/model/vehicle-color.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The palette of the 256 colors SA-MP and open.mp paint vehicles with, each with its number on it, in the order of the numbers
 * and sixteen to a row, with the way to set none beside what the color under the pointer or the focus is.
 * The color that is set is marked. A click sets one and leaves the palette open, so that several can be tried on the model.
 * It is one stop of the Tab key, which has the focus first where a color is set, and the arrow keys go through the colors.
 *
 * @param props - The vehicle palette props
 * @returns The rendered palette
 */
function VehiclePalette(props: IVehiclePaletteProps): JSX.Element {
  const { title, value, onPick } = props;
  const set = isMixed(value) ? null : value;
  const [pointed, setPointed] = useState<number | null>(null);
  const marked = set === null ? null : toPaletteNumber(set);
  const [focused, setFocused] = useState(marked ?? 0);
  const ref = useRef<HTMLDivElement>(null);
  const told = pointed ?? set;
  const color = told === null ? null : getVehicleColor(told);

  /**
   * @description
   * Go through the colors with the arrow keys, and to the ends with Home and End
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const next = movePaletteColor(focused, event.key);

    if (next !== null) {
      event.preventDefault();
      setFocused(next);
      ref.current?.querySelector<HTMLElement>(`[data-color="${next}"]`)?.focus();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-6 items-center justify-between gap-3 text-xs">
        <p className="flex min-w-0 items-center gap-2">
          <span className="font-medium">{title}</span>

          <span data-slot="palette-told" className="text-muted-foreground tabular-nums">
            {color === null ? told === null ? t("models.vehiclePalette.mixed") : t("models.vehiclePalette.none") : `${told} · ${formatVehicleColor(color)}`}
          </span>
        </p>

        <Tooltip>
          <TooltipTrigger
            render={<Button variant="outline" size="sm" aria-pressed={set === NO_VEHICLE_COLOR} className="aria-pressed:border-muted-foreground aria-pressed:bg-accent" onClick={() => onPick(NO_VEHICLE_COLOR)} />}
          >
            {t("models.vehiclePalette.none")}
          </TooltipTrigger>

          <TooltipContent align="end" className="h-auto max-w-64 flex-col items-start gap-0.5 py-1 whitespace-normal">
            <span>{t("models.noColorWhichIs1")}</span>
            <span className="text-muted-foreground">{NO_COLOR_HINT}</span>
          </TooltipContent>
        </Tooltip>
      </div>

      <div ref={ref} role="listbox" aria-label={title} className="grid w-max grid-cols-16 gap-px forced-color-adjust-none" onKeyDown={onKeyDown} onPointerLeave={() => setPointed(null)} onBlur={() => setPointed(null)}>
        {VEHICLE_COLORS.map((shown, number) => (
          <button
            // Two numbers can have one color: the number is what tells them apart.
            key={`color-${String(number)}`}
            type="button"
            role="option"
            data-color={number}
            data-first-focus={number === marked || undefined}
            aria-selected={number === marked}
            aria-description={formatVehicleColor(shown)}
            tabIndex={number === focused ? 0 : -1}
            className={cn(
              "relative size-6 rounded-xs text-[0.5625rem] leading-6 tabular-nums outline-none hover:z-10 hover:ring-2 hover:ring-foreground/70 focus-frame focus-visible:z-10 [--frame-offset:1px] focus-visible:shadow-[0_0_0_1px_var(--stage)]",
              isLightColor(shown) ? "text-black" : "text-white",
              number === marked && "z-10 ring-2 ring-primary ring-offset-1 ring-offset-popover",
            )}
            style={{ backgroundColor: toCssColor(shown) }}
            onClick={() => {
              setFocused(number);
              onPick(number);
            }}
            onPointerEnter={() => setPointed(number)}
            onFocus={() => setPointed(number)}
          >
            {number}
          </button>
        ))}
      </div>
    </div>
  );
}

export default VehiclePalette;
