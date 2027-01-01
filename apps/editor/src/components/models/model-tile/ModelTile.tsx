import type { JSX } from "react";

import type { IModelTileProps } from "../../../core/types/props/model-tile.props.type.ts";

import { formatModel } from "../../../core/model/number.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import ModelPortrait from "../model-portrait/ModelPortrait.tsx";



/**
 * @description
 * A model as the model picker offers it: a small picture of it where the user's game is known, its name and its number.
 * It is a button that picks the model, and is marked while the model is the one that is set.
 *
 * @param props - The model tile props
 * @returns The rendered tile
 */
function ModelTile(props: IModelTileProps): JSX.Element {
  const { model, index, selected, isStop, isPictured, onPick, onHold } = props;

  return (
    <button
      type="button"
      data-slot="model-tile"
      data-index={index}
      tabIndex={isStop ? 0 : -1}
      aria-pressed={selected}
      aria-label={`${model.name} ${model.id}`}
      title={`${formatModel(model.id, model.name)}${model.modelName === model.name ? "" : `, ${model.modelName}`}`}
      className="flex min-w-0 touch-pan-y flex-col gap-0.5 rounded-lg border border-transparent p-1.5 text-start transition-colors hover:bg-muted focus-frame aria-pressed:border-primary aria-pressed:bg-accent"
      onPointerDown={event => onHold?.(event.nativeEvent)}
      onClick={onPick}
    >
      {isPictured && <ModelPortrait key={model.id} model={model.id} className="h-19 w-full" />}
      <span className={cn("w-full truncate text-xs", isPictured && "mt-0.5")}>{model.name}</span>
      {" "}
      <span className="text-[0.6875rem] leading-3 text-muted-foreground tabular-nums">{model.id}</span>
    </button>
  );
}

export default ModelTile;
