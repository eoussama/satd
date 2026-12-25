import type { JSX } from "react";

import type { IModelPortraitProps } from "../../../core/types/props/model-portrait.props.type.ts";

import { Box } from "lucide-react";
import { cn } from "../../../core/utils/cn.ts";
import { usePortrait } from "../../../hooks/portrait.hook.ts";



/**
 * @description
 * The small picture of a model in a list, or a mark in its place while it is not made yet, which is fainter,
 * and when there is none to be had
 *
 * @param props - The model portrait props
 * @returns The rendered picture
 */
function ModelPortrait(props: IModelPortraitProps): JSX.Element {
  const { model, className } = props;
  const [ref, state] = usePortrait(model);

  return (
    <span data-slot="model-portrait" className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-stage p-0.5", className)}>
      <canvas ref={ref} aria-hidden width={1} height={1} className={cn("aspect-square h-full object-contain", state !== "drawn" && "invisible")} />
      {state !== "drawn" && <Box aria-hidden className={cn("absolute size-4 text-muted-foreground", state === "waiting" && "opacity-40")} />}
    </span>
  );
}

export default ModelPortrait;
