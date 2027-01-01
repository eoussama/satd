import type { JSX } from "react";

import type { ICustomRowProps } from "../../../core/types/props/custom-row.props.type.ts";

import { t } from "@satd/language";
import { Box, FileUp, Trash2 } from "lucide-react";
import { removeCustom } from "../../../core/custom/custom.helper.ts";
import { getCustomName, toCustomLibrary } from "../../../core/custom/entry.helper.ts";
import { formatBytes } from "../../../core/game/format.helper.ts";
import { formatModel, isCustomSkinNumber } from "../../../core/model/number.helper.ts";
import { useModelName } from "../../../hooks/model-name.hook.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ModelPortrait from "../model-portrait/ModelPortrait.tsx";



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
  const baseName = useModelName(base);
  const isMissing = status?.isMissing === true;
  const problem = isMissing ? t("models.thisBrowserDoesNotHaveItsFiles") : status?.problem ?? null;
  const name = getCustomName(entry);

  return (
    <li data-slot="custom-row" className="flex items-center gap-3 py-2">
      {isKnown && !isMissing
        // Other files make another picture.
        ? <ModelPortrait key={`${shape.hash} ${textures.hash} ${base}`} model={model} className="size-11" />
        : <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-stage"><Box aria-hidden className="size-4 text-muted-foreground" /></span>}

      <div className="flex min-w-0 flex-1 flex-col text-xs">
        <p className="flex items-baseline gap-2">
          <span className="truncate text-sm font-medium">{name}</span>
          <span className="shrink-0 tabular-nums">{model}</span>
        </p>

        <p className="truncate text-muted-foreground" title={t("models.nameName2ASpriteTakesATexture", { name: shape.name, name2: textures.name, model: toCustomLibrary(model) })}>
          {t(isCustomSkinNumber(model) ? "models.skinBasedOnBaseSize" : "models.objectBasedOnBaseSize", { base: formatModel(base, baseName), size: formatBytes(shape.size + textures.size) })}
        </p>

        {problem !== null && <p className="text-pretty text-warning">{problem}</p>}
      </div>

      {isMissing
        ? <Button variant="outline" size="sm" onClick={onGive}>{t("common.giveItsFiles")}</Button>
        : (
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("common.giveNameOtherFiles", { name })} onClick={onGive} />}>
                <FileUp className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>{t("models.giveItOtherFiles")}</TooltipContent>
            </Tooltip>
          )}

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("common.removeName", { name })} onClick={() => removeCustom(entry)} />}>
          <Trash2 className="size-3.5" />
        </TooltipTrigger>
        <TooltipContent align="end">{t("models.removeItFromTheProject")}</TooltipContent>
      </Tooltip>
    </li>
  );
}

export default CustomRow;
