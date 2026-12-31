import type { JSX } from "react";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { listSceneOptions } from "../../../core/background/scene-option.helper.ts";
import { findScene, getSceneThumbnail } from "../../../core/background/scene.helper.ts";
import { NO_SCENE } from "../../../core/consts/scene.const.ts";
import { SETUP_TILE } from "../../../core/consts/setup.const.ts";
import { setNewProjects } from "../../../core/setup/choice.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What new projects can be laid over: black, and the pictures of San Andreas, by a small picture of each. The tooltip of one is its name.
 *
 * @returns The rendered tiles
 */
function SceneTiles(): JSX.Element {
  const scene = useSettingsStore(state => state.settings.editor.scene);

  /**
   * @description
   * Lay new projects over what was picked. A click on the one they are over lets go of its tile, and changes nothing.
   *
   * @param pressed - What the tile stands for that is pressed now, or nothing when none is
   */
  const pick = (pressed: string | undefined): void => {
    if (pressed !== undefined) {
      setNewProjects({ scene: pressed === NO_SCENE ? null : pressed });
    }
  };

  return (
    <ToggleGroup className="grid grid-cols-3 gap-2" value={[scene ?? NO_SCENE]} onValueChange={([pressed]) => pick(pressed)}>
      {listSceneOptions().map(({ value, label }) => {
        const picture = findScene(value);

        return (
          <Tooltip key={value}>
            <TooltipTrigger render={<Toggle value={value} aria-label={label} className={cn(SETUP_TILE, "h-15")} />}>
              {picture === null
                ? <span className="size-full bg-screen forced-color-adjust-none" />
                : <img src={getSceneThumbnail(picture)} alt="" width={192} height={108} draggable={false} className="size-full object-cover" />}
            </TooltipTrigger>

            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        );
      })}
    </ToggleGroup>
  );
}

export default SceneTiles;
