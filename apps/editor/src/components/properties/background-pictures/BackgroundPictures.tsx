import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IScene } from "../../../core/types/scene.type.ts";

import { t } from "@satd/language";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { choosePicture, showOwnPicture, showScene } from "../../../core/background/picture.helper.ts";
import { getSceneThumbnail, getShownScene } from "../../../core/background/scene.helper.ts";
import { SCENES } from "../../../core/consts/scene.const.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useOwnPicture } from "../../../hooks/own-picture.hook.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What each picture to pick from looks like: a small picture with a frame, which is that of what is selected on the one that shows
 */
const TILE = "relative flex h-11 cursor-pointer items-center justify-center overflow-hidden rounded-md border text-muted-foreground hover:border-muted-foreground focus-frame aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary";

/**
 * @description
 * The pictures the project can be laid over: those of San Andreas, by a small picture of each, and one of the user's own.
 * One is fetched once it is picked, and lies behind the TextDraws as soon as it is there. One that takes its time says that it is on its way.
 * The last shows the user's own picture again where the browser keeps one for the project, and asks for one where it does not.
 *
 * @returns The rendered pictures
 */
function BackgroundPictures(): JSX.Element {
  const shown = useViewStore(state => getShownScene(state.background));
  const isPicture = usePictureStore(state => state.picture !== null);
  const hasOwn = useOwnPicture();
  const [coming, setComing] = useState<TNullable<string>>(null);

  /**
   * @description
   * Lay the project over a picture of San Andreas, and say that it is on its way until it is there
   *
   * @param scene - The picture
   * @returns A promise that settles once it is there, or is known not to come
   */
  const pick = async (scene: IScene): Promise<void> => {
    setComing(scene.name);
    await showScene(scene);
    setComing(now => now === scene.name ? null : now);
  };

  return (
    <div role="group" aria-label={t("properties.backgroundPictures.pictures")} className="grid grid-cols-3 gap-1.5">
      {SCENES.map(scene => (
        <Tooltip key={scene.name}>
          <TooltipTrigger render={<button type="button" tabIndex={0} aria-label={scene.title} aria-pressed={shown === scene.name} aria-busy={coming === scene.name || undefined} className={TILE} onClick={() => void pick(scene)} />}>
            <img src={getSceneThumbnail(scene)} alt="" width={192} height={108} draggable={false} className="size-full object-cover" />
            {coming === scene.name && <span className="absolute inset-0 flex animate-late items-center justify-center bg-background/70 text-foreground"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" /></span>}
          </TooltipTrigger>

          <TooltipContent>{scene.title}</TooltipContent>
        </Tooltip>
      ))}

      <Tooltip>
        <TooltipTrigger render={<button type="button" tabIndex={0} aria-label={t("properties.yourOwnPicture")} aria-pressed={shown === null && isPicture} className={cn(TILE, "border-dashed border-input aria-pressed:border-solid")} onClick={() => void (hasOwn ? showOwnPicture() : choosePicture())} />}>
          <ImagePlus className="size-4" />
        </TooltipTrigger>

        <TooltipContent>{t("properties.yourOwnPicture")}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export default BackgroundPictures;
