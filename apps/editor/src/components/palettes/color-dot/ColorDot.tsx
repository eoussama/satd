import type { JSX } from "react";

import type { IColorDotProps } from "../../../core/types/props/color-dot.props.type.ts";

import { toCssColor } from "../../../core/color/color.helper.ts";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * A small picture of a color beside its name, over the squares that show through one that is not solid. It is round, as every color of a palette is,
 * unless it is styled otherwise. Colors that differ show as stripes.
 *
 * @param props - The color dot props
 * @returns The rendered picture
 */
function ColorDot(props: IColorDotProps): JSX.Element {
  const { color, className } = props;

  return (
    <span aria-hidden="true" data-slot="color-dot" className={cn("relative size-4 shrink-0 forced-color-adjust-none overflow-hidden rounded-full border border-input bg-checker", className)}>
      <span className={cn("absolute inset-0", color === null && "bg-[repeating-linear-gradient(135deg,var(--wire)_0_2px,transparent_2px_5px)]")} style={color === null ? undefined : { backgroundColor: toCssColor(color) }} />
    </span>
  );
}

export default ColorDot;
