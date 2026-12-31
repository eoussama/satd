import type { JSX } from "react";

import type { IPaletteEntryProps } from "../../../core/types/props/palette-entry.props.type.ts";

import { formatHexColor } from "@satd/model";
import { memo } from "react";
import { toEntryId } from "../../../core/palette/entry.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { PopoverTrigger } from "../../ui/popover.tsx";
import ColorDot from "../color-dot/ColorDot.tsx";



/**
 * @description
 * A color of a palette in the list of them: a row with a round picture of it, its name and its value, which opens the page it is changed on
 *
 * @param props - The palette entry props
 * @returns The rendered row
 */
function PaletteEntry(props: IPaletteEntryProps): JSX.Element {
  const { palette, color, isOn, isStop } = props;

  return (
    <PopoverTrigger
      id={toEntryId(palette.id, color.id)}
      tabIndex={isStop ? 0 : -1}
      data-slot="palette-entry"
      data-color={color.id}
      aria-current={isOn || undefined}
      className={cn("flex h-7 w-full items-center gap-2 pe-3 ps-9.5 text-start text-xs focus-frame [--frame-offset:-2px]", isOn ? "bg-selected hover:bg-accent" : "hover:bg-muted")}
    >
      <ColorDot color={color.color} />
      <span title={color.name} className="min-w-0 flex-1 truncate">{color.name}</span>
      {" "}
      <span className="shrink-0 text-muted-foreground tabular-nums">{formatHexColor(color.color)}</span>
    </PopoverTrigger>
  );
}

export default memo(PaletteEntry);
