import type { JSX, KeyboardEvent } from "react";

import type { IPaletteSwatchesProps } from "../../../core/types/props/palette-swatches.props.type.ts";

import { joinParts, t } from "@satd/language";
import { formatHexColor } from "@satd/model";
import { Plus } from "lucide-react";
import { memo, useId, useRef, useState } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { toReadingKey } from "../../../core/utils/direction.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * How many colors stand in a row, which is how many the game has under them
 */
const COLUMNS = 9;

/**
 * @description
 * The colors of a palette under its name, each a round swatch to pick at a click. The one that is followed is marked, and is scrolled to as it opens.
 * A color that only happens to be the same is not. The Tab key stops once at them, and the arrow keys go through them.
 * Beside the name is the way to put the color there is into the palette.
 *
 * @param props - The palette swatches props
 * @returns The rendered colors
 */
function PaletteSwatches(props: IPaletteSwatchesProps): JSX.Element {
  const { palette, followed, canAdd, onAdd, onPick } = props;
  const { colors, name } = palette;
  const [gone, setGone] = useState<string>();
  const listRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const add = t("palettes.addThisColorToName", { name });
  const stop = [gone, followed].find(known => colors.some(color => color.id === known)) ?? colors[0]?.id;

  /**
   * @description
   * Go through the colors with the arrow keys, and to the first and the last one with Home and End
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const buttons = Array.from(listRef.current?.querySelectorAll("button") ?? []);
    const index = buttons.findIndex(button => button === document.activeElement);
    const steps: Readonly<Record<string, number>> = { ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index - COLUMNS, ArrowDown: index + COLUMNS, Home: 0, End: buttons.length - 1 };
    const next = steps[toReadingKey(event.key)];

    if (next !== undefined) {
      event.preventDefault();
      buttons[next]?.focus();
    }
  };

  return (
    <div data-slot="palette-swatches" className="flex flex-col gap-1">
      <div className="flex h-5 items-center justify-between gap-1">
        <span id={headingId} title={name} className="min-w-0 truncate text-[0.6875rem] leading-4 text-muted-foreground">{name}</span>

        {canAdd && (
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={add} className="-me-1" onClick={() => onAdd(palette)} />}>
              <Plus />
            </TooltipTrigger>

            <TooltipContent align="end">{add}</TooltipContent>
          </Tooltip>
        )}
      </div>

      {colors.length > 0 && (
        <div ref={listRef} role="toolbar" aria-labelledby={headingId} className="grid grid-cols-[repeat(9,1.5rem)] justify-between gap-y-0.5 forced-color-adjust-none" onKeyDown={onKeyDown}>
          {colors.map((color) => {
            const label = joinParts([color.name, formatHexColor(color.color)]);

            return (
              <Tooltip key={color.id}>
                <TooltipTrigger
                  render={(
                    <button
                      ref={color.id === followed ? reveal : undefined}
                      type="button"
                      tabIndex={color.id === stop ? 0 : -1}
                      aria-label={label}
                      aria-pressed={color.id === followed}
                      className="relative size-6 overflow-hidden rounded-full border border-input bg-checker hover:border-muted-foreground focus-frame aria-pressed:border-foreground"
                      onFocus={() => setGone(color.id)}
                      onClick={() => onPick(palette, color)}
                    />
                  )}
                >
                  <span className="absolute inset-0 inset-ring-popover in-aria-pressed:rounded-[inherit] in-aria-pressed:inset-ring-2" style={{ backgroundColor: toCssColor(color.color) }} />
                </TooltipTrigger>

                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default memo(PaletteSwatches);
