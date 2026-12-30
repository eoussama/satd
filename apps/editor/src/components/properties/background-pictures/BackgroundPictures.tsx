import type { JSX } from "react";

import { ImagePlus } from "lucide-react";
import { choosePicture, showOwnPicture, showScene } from "../../../core/background/picture.helper.ts";
import { getSceneThumbnail, getShownScene } from "../../../core/background/scene.helper.ts";
import { SCENES } from "../../../core/consts/scene.const.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useOwnPicture } from "../../../hooks/own-picture.hook.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What each picture to pick from looks like: a small picture with a frame, which is that of what is selected on the one that shows
 */
const TILE = "relative flex h-11 cursor-pointer items-center justify-center overflow-hidden rounded-sm border text-muted-foreground hover:border-muted-foreground focus-frame aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary";

/**
 * @description
 * The pictures the project can be laid over: those of San Andreas, by a small picture of each, and one of the user's own.
 * One is fetched once it is picked, and lies behind the TextDraws as soon as it is there. The last shows the user's own picture again
 * where the browser keeps one for the project, and asks for one where it does not.
 *
 * @returns The rendered pictures
 */
function BackgroundPictures(): JSX.Element {
  const shown = useViewStore(state => getShownScene(state.background));
  const hasOwn = useOwnPicture();

  return (
    <div role="group" aria-label="Pictures" className="grid grid-cols-3 gap-1.5">
      {SCENES.map(scene => (
        <Tooltip key={scene.name}>
          <TooltipTrigger render={<button type="button" tabIndex={0} aria-label={scene.title} aria-pressed={shown === scene.name} className={TILE} onClick={() => void showScene(scene)} />}>
            <img src={getSceneThumbnail(scene)} alt="" width={192} height={108} draggable={false} className="size-full object-cover" />
          </TooltipTrigger>

          <TooltipContent>{scene.title}</TooltipContent>
        </Tooltip>
      ))}

      <Tooltip>
        <TooltipTrigger render={<button type="button" tabIndex={0} aria-label="Your own picture" aria-pressed={shown === null} className={cn(TILE, "border-dashed border-input aria-pressed:border-solid")} onClick={() => void (hasOwn ? showOwnPicture() : choosePicture())} />}>
          <ImagePlus className="size-4" />
        </TooltipTrigger>

        <TooltipContent>Your own picture</TooltipContent>
      </Tooltip>
    </div>
  );
}

export default BackgroundPictures;
