import type { TColor } from "@satd/model";
import type { JSX } from "react";

import type { IBackground } from "../../../core/types/background.type.ts";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { t } from "@satd/language";
import { withAlpha } from "@satd/model";
import { ImagePlus, Palette } from "lucide-react";
import { useRef } from "react";
import { chooseNewPicture } from "../../../core/background/new-picture.helper.ts";
import { readBackgroundOption, withBackgroundOption } from "../../../core/background/option.helper.ts";
import { getSceneThumbnail, withPicture } from "../../../core/background/scene.helper.ts";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { COLORS_PART } from "../../../core/consts/part.const.ts";
import { SCENES } from "../../../core/consts/scene.const.ts";
import { SETUP_TILE } from "../../../core/consts/setup.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { isLightColor } from "../../../core/model/vehicle-color.helper.ts";
import { setNewProjects } from "../../../core/setup/choice.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useNewPicture } from "../../../hooks/new-picture.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What a tile of a background looks like, and what fills it, whatever colors the system has
 */
const [TILE, FILL] = [cn(SETUP_TILE, "h-14 items-center justify-center"), "absolute inset-0 forced-color-adjust-none"];

/**
 * @description
 * What has nothing of the picker be seen for as long as nothing is in it: that it is on its way is said after a moment, and one that was closed before it arrived goes at once
 */
const PICKER = "has-[.animate-late]:animate-late data-closed:has-[.animate-late]:hidden";

/**
 * @description
 * What fills the screen in one way alone, with the pattern or the shade it fills it with
 */
const PLAIN: ReadonlyArray<readonly [option: string, title: string, fill: string]> = [
  [EBackground.BLACK, t("setup.backgroundTiles.black"), "bg-screen"],
  [EBackground.WHITE, t("setup.backgroundTiles.white"), "bg-white"],
  [EBackground.CHECKERBOARD, t("setup.backgroundTiles.checkerboard"), "bg-checker"],
];

/**
 * @description
 * What new projects can be laid over, each by a small picture of it: black, white, a checkerboard, a color and a picture of the user's own, and under them
 * the pictures of San Andreas, where the editor comes with them. The tooltip of one is its name. What is picked lies behind the project in the setup at once.
 *
 * - The one for a color has that color, and opens the picker, which the properties have for the background of a project. A color is always solid.
 *   The picker is loaded as any other is, and the setup does not wait for it.
 * - The one for a picture of the user's own shows it once there is one, and asks for another when it is on already. Where the browser has none
 *   new projects are over black, whatever the settings say, and black is the one that is on.
 *
 * @returns The rendered tiles
 */
function BackgroundTiles(): JSX.Element {
  const background = useSettingsStore(state => state.settings.editor.background);
  const picture = useNewPicture();
  const originRef = useRef<IBackground>(background);
  const option = readBackgroundOption(background);
  const solid = withAlpha(background.color, 255);
  const shown = option === EBackground.PICTURE && picture === null ? EBackground.BLACK : option;

  /**
   * @description
   * Lay new projects over something from now on, and the new one behind the setup as well
   *
   * @param next - What lies behind their TextDraws
   */
  const set = (next: IBackground): void => {
    setNewProjects({ background: next });
  };

  /**
   * @description
   * Lay new projects over a color, solid: a screen hides all of what lies behind it
   *
   * @param color - The color
   */
  const fill = (color: TColor): void => {
    set({ kind: EBackground.COLOR, color: withAlpha(color, 255) });
  };

  /**
   * @description
   * Take what was clicked. A click on the tile that is on lets go of it, and changes nothing but for the user's own picture, which is replaced.
   * One that is not there yet is asked for in the click itself.
   *
   * @param pressed - What the tile stands for that is pressed now, or nothing when none is
   */
  const pick = (pressed: string | undefined): void => {
    if (pressed === undefined ? shown === EBackground.PICTURE : pressed === EBackground.PICTURE && picture === null) {
      void chooseNewPicture(set);
    }
    else if (pressed !== undefined) {
      set(withBackgroundOption(background, pressed));
    }
  };

  return (
    <ToggleGroup className="grid grid-cols-5 gap-2" value={[shown]} onValueChange={([pressed]) => pick(pressed)}>
      {PLAIN.map(([value, title, pattern]) => (
        <Tooltip key={value}>
          <TooltipTrigger render={<Toggle value={value} aria-label={title} className={TILE} />}>
            <span className={cn(FILL, pattern)} />
          </TooltipTrigger>

          <TooltipContent>{title}</TooltipContent>
        </Tooltip>
      ))}

      <Popover>
        <Tooltip>
          <TooltipTrigger render={<PopoverTrigger render={<Toggle value={EBackground.COLOR} aria-label={t("setup.backgroundTiles.color")} className={TILE} />} />}>
            <span className={cn(FILL, "flex items-center justify-center", isLightColor(solid) ? "text-black" : "text-white")} style={{ backgroundColor: toCssColor(solid) }}>
              <Palette className="size-4" />
            </span>
          </TooltipTrigger>

          <TooltipContent>{t("setup.backgroundTiles.color")}</TooltipContent>
        </Tooltip>

        <PopoverContent aria-label={t("setup.backgroundTiles.backgroundColor")} initialFocus={findFirstFocus} align="center" sideOffset={8} className={PICKER}>
          <LoadedPart
            part={COLORS_PART}
            what={t("setup.backgroundTiles.theColors")}
            props={{
              color: solid,
              isSolid: true,
              onStart: () => {
                originRef.current = background;
              },
              onChange: fill,
              onEnd: keep => !keep && set(originRef.current),
              onPick: fill,
            }}
          />
        </PopoverContent>
      </Popover>

      <Tooltip>
        <TooltipTrigger render={<Toggle value={EBackground.PICTURE} aria-label={t("setup.yourOwnPicture")} className={cn(TILE, (picture ?? null) === null && "border-dashed border-input")} />}>
          {(picture ?? null) === null ? <ImagePlus className="size-4" /> : <img src={picture?.url} alt="" draggable={false} className="size-full" />}
        </TooltipTrigger>

        <TooltipContent>{t("setup.yourOwnPicture")}</TooltipContent>
      </Tooltip>

      {SCENES.map(scene => (
        <Tooltip key={scene.name}>
          <TooltipTrigger render={<Toggle value={readBackgroundOption(withPicture(background, scene.name))} aria-label={scene.title} className={TILE} />}>
            <img src={getSceneThumbnail(scene)} alt="" width={192} height={108} draggable={false} className="size-full object-cover" />
          </TooltipTrigger>

          <TooltipContent>{scene.title}</TooltipContent>
        </Tooltip>
      ))}
    </ToggleGroup>
  );
}

export default BackgroundTiles;
