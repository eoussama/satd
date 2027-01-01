import type { JSX } from "react";

import type { INumberPropertyProps } from "../../../core/types/props/number-property.props.type.ts";

import { t } from "@satd/language";
import { Ban } from "lucide-react";
import { useRef } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { NO_COLOR_HINT } from "../../../core/consts/vehicle.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { getVehicleColor } from "../../../core/model/vehicle-color.helper.ts";
import { getBesideOffset } from "../../../core/panel/beside.helper.ts";
import { toSetEdit } from "../../../core/properties/edit.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { changeField, getSharedField } from "../../../core/properties/readers.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import NumberProperty from "../../properties/number-property/NumberProperty.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import VehiclePalette from "../vehicle-palette/VehiclePalette.tsx";



/**
 * @description
 * The field of one of the two colors of a vehicle: a swatch of the color, which opens the palette of all there are,
 * and its number, for whoever knows it. The palette opens beside the panel, whose small view shows the model being painted.
 * A color that is not set shows as an empty swatch, which is a choice to be made and not a field that does nothing.
 *
 * @param props - The selected TextDraws, and which of the two colors the field is for
 * @returns The rendered field
 */
function VehicleColorProperty(props: INumberPropertyProps): JSX.Element {
  const { textdraws, field, title } = props;
  const value = getSharedField(textdraws, field);
  const color = isMixed(value) ? null : getVehicleColor(value);
  const ref = useRef<HTMLButtonElement>(null);
  const label = t("models.pickTitle", { title: field.title });

  return (
    <div data-slot="vehicle-color" className="flex min-w-17 flex-1 items-center gap-1.5">
      <Popover>
        <Tooltip>
          <TooltipTrigger
            render={(
              <PopoverTrigger
                ref={ref}
                aria-label={label}
                className={cn(
                  "flex size-6 shrink-0 forced-color-adjust-none items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:border-muted-foreground focus-frame data-popup-open:border-ring",
                  color === null && "border-dashed",
                  isMixed(value) && "bg-[repeating-linear-gradient(135deg,var(--muted-foreground)_0_2px,transparent_2px_5px)]",
                )}
                style={color === null ? undefined : { backgroundColor: toCssColor(color) }}
              />
            )}
          >
            {color === null && !isMixed(value) && <Ban aria-hidden className="size-3" />}
          </TooltipTrigger>

          <TooltipContent align="start">{label}</TooltipContent>
        </Tooltip>

        <PopoverContent aria-label={field.title} data-steps="" initialFocus={findFirstFocus} side="inline-start" align="start" sideOffset={({ positioner, side }) => getBesideOffset(ref.current, positioner.width, side)}>
          <VehiclePalette title={field.title} value={value} onPick={number => changeField(field, toSetEdit(field, number))} />
        </PopoverContent>
      </Popover>

      <NumberProperty textdraws={textdraws} field={field} title={title} hint={color === null && !isMixed(value) ? NO_COLOR_HINT : undefined} />
    </div>
  );
}

export default VehicleColorProperty;
