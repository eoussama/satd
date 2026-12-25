import type { JSX } from "react";

import type { IModelTileProps } from "../../../core/types/props/model-tile.props.type.ts";

import { Box } from "lucide-react";
import { formatModel } from "../../../core/model/number.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { usePortrait } from "../../../hooks/portrait.hook.ts";



/**
 * @description
 * The picture of a model in its tile, or a mark in its place while it is not made yet or when there is none to be had
 *
 * @param props - The number of the model
 * @returns The rendered picture
 */
function Portrait(props: Readonly<Record<"model", number>>): JSX.Element {
  const [ref, state] = usePortrait(props.model);

  return (
    <span className="relative flex h-19 w-full items-center justify-center overflow-hidden rounded-sm bg-stage">
      <canvas ref={ref} aria-hidden width={1} height={1} className={cn("size-18 object-contain", state !== "drawn" && "invisible")} />
      {state !== "drawn" && <Box aria-hidden className={cn("absolute size-4 text-muted-foreground", state === "waiting" && "opacity-40")} />}
    </span>
  );
}

/**
 * @description
 * A model as the model picker offers it: a small picture of it where the user's game is known, its name and its number.
 * It is a button that picks the model, and is marked while the model is the one that is set.
 *
 * @param props - The model tile props
 * @returns The rendered tile
 */
function ModelTile(props: IModelTileProps): JSX.Element {
  const { model, index, selected, isStop, isPictured, onPick } = props;

  return (
    <button
      type="button"
      data-slot="model-tile"
      data-index={index}
      tabIndex={isStop ? 0 : -1}
      aria-pressed={selected}
      aria-label={formatModel(model.id, model.name)}
      title={`${formatModel(model.id, model.name)}${model.modelName === model.name ? "" : `, ${model.modelName}`}`}
      className="flex min-w-0 flex-col gap-0.5 rounded-md border border-transparent p-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-pressed:border-primary aria-pressed:bg-accent"
      onClick={onPick}
    >
      {isPictured && <Portrait key={model.id} model={model.id} />}
      <span className={cn("w-full truncate text-xs", isPictured && "mt-0.5")}>{model.name}</span>
      <span className="text-[0.6875rem] leading-3 text-muted-foreground tabular-nums">{model.id}</span>
    </button>
  );
}

export default ModelTile;
