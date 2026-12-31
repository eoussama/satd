import type { JSX } from "react";

import { TARGET_CHOICES } from "../../../core/consts/pawn-options.const.ts";
import { SCENES } from "../../../core/consts/scene.const.ts";
import { setNewProjects } from "../../../core/setup/choice.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import HudSwitches from "../hud-switches/HudSwitches.tsx";
import SceneTiles from "../scene-tiles/SceneTiles.tsx";
import SetupRow from "../setup-row/SetupRow.tsx";
import ThemeTiles from "../theme-tiles/ThemeTiles.tsx";



/**
 * @description
 * What the editor asks as it is set up: the server the code of new projects is for, the theme, what lies behind the TextDraws of new projects,
 * and what of the game shows over the screen. Each is filled in with what the settings say, is in force as it is picked, and is a setting like any other.
 * The backgrounds are left out of a version of the editor that comes without the pictures.
 *
 * @returns The rendered rows
 */
function SetupChoices(): JSX.Element {
  const server = useSettingsStore(state => state.settings.editor.server);

  /**
   * @description
   * Start new projects for the server whose button was clicked. A click on the one they are for already changes nothing.
   *
   * @param pressed - The server whose button is pressed now, or nothing when none is
   */
  const pickServer = (pressed: string | undefined): void => {
    const picked = TARGET_CHOICES.find(({ value }) => value === pressed);

    if (picked !== undefined) {
      setNewProjects({ server: picked.value });
    }
  };

  return (
    <div className="flex flex-col gap-5 px-5 py-4">
      <SetupRow label="Server" hint="What the code of new projects is written for.">
        <ToggleGroup className="h-7" value={[server]} onValueChange={([pressed]) => pickServer(pressed)}>
          {TARGET_CHOICES.map(({ value, label }) => <ToggleGroupItem key={value} value={value} className="min-w-20">{label}</ToggleGroupItem>)}
        </ToggleGroup>
      </SetupRow>

      <SetupRow label="Theme" hint="Auto follows your system.">
        <ThemeTiles />
      </SetupRow>

      {SCENES.length > 0 && (
        <SetupRow label="Background" hint="Behind the TextDraws of new projects.">
          <SceneTiles />
        </SetupRow>
      )}

      <SetupRow label="What the game shows" hint="Over the screen, to lay things out around.">
        <HudSwitches />
      </SetupRow>
    </div>
  );
}

export default SetupChoices;
