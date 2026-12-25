import type { JSX } from "react";

import type { ICustomRowProps } from "../../../core/types/props/custom-row.props.type.ts";

import { Box, FileUp, Trash2 } from "lucide-react";
import { removeCustom } from "../../../core/custom/custom.helper.ts";
import { getCustomName, toCustomLibrary } from "../../../core/custom/entry.helper.ts";
import { formatBytes } from "../../../core/game/format.helper.ts";
import { getModelName } from "../../../core/model/name.helper.ts";
import { formatModel, isCustomSkinNumber } from "../../../core/model/number.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { usePortrait } from "../../../hooks/portrait.hook.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The small picture of a custom model, or a mark in its place until it is made and when there is none
 *
 * @param props - The number of the model
 * @returns The rendered picture
 */
function Portrait(props: Readonly<Record<"model", number>>): JSX.Element {
  const [ref, state] = usePortrait(props.model);

  return (
    <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-stage">
      <canvas ref={ref} aria-hidden width={1} height={1} className={cn("size-10 object-contain", state !== "drawn" && "invisible")} />
      {state !== "drawn" && <Box aria-hidden className="absolute size-4 text-muted-foreground" />}
    </span>
  );
}

/**
 * @description
 * A custom model of the project in the list of them: a small picture of it, what it is called, its number and what it is based on,
 * its two files, and what is wrong with it if anything is. It can be given other files, and be taken out of the project.
 * One whose files this browser does not have says so first, and asks for them.
 *
 * @param props - The custom row props
 * @returns The rendered row
 */
function CustomRow(props: ICustomRowProps): JSX.Element {
  const { entry, onGive } = props;
  const { model, base, shape, textures } = entry;
  const status = useCustomStore(state => state.statuses.get(model));
  const isKnown = useGameStore(state => state.game !== null);

  // The name of what it is based on may only be known once the game was asked for it.
  useModelStore(state => state.names);

  const isMissing = status?.isMissing === true;
  const problem = isMissing ? "This browser does not have its files." : status?.problem ?? null;
  const name = getCustomName(entry);

  return (
    <li data-slot="custom-row" className="flex items-center gap-3 py-2">
      {isKnown && !isMissing
        // Other files make another picture.
        ? <Portrait key={`${shape.hash} ${textures.hash} ${base}`} model={model} />
        : <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-stage"><Box aria-hidden className="size-4 text-muted-foreground" /></span>}

      <div className="flex min-w-0 flex-1 flex-col text-xs">
        <p className="flex items-baseline gap-2">
          <span className="truncate text-sm font-medium">{name}</span>
          <span className="shrink-0 tabular-nums">{model}</span>
        </p>

        <p className="truncate text-muted-foreground" title={`${shape.name}, ${textures.name}. A sprite takes a texture of it as ${toCustomLibrary(model)}:name.`}>
          {`${isCustomSkinNumber(model) ? "Skin" : "Object"} based on ${formatModel(base, getModelName(base))}, ${formatBytes(shape.size + textures.size)}`}
        </p>

        {problem !== null && <p className="text-pretty text-warning">{problem}</p>}
      </div>

      {isMissing
        ? <Button size="sm" onClick={onGive}>Give its files</Button>
        : (
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Give ${name} other files`} onClick={onGive} />}>
                <FileUp className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>Give it other files</TooltipContent>
            </Tooltip>
          )}

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${name}`} onClick={() => removeCustom(entry)} />}>
          <Trash2 className="size-3.5" />
        </TooltipTrigger>
        <TooltipContent align="end">Remove it from the project</TooltipContent>
      </Tooltip>
    </li>
  );
}

export default CustomRow;
