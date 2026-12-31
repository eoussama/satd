import type { JSX } from "react";

import { EHudPart } from "@satd/hud";
import { useId } from "react";
import { showHudPart } from "../../../core/hud/parts.helper.ts";
import { isGameHudShown, showGameHud } from "../../../core/setup/choice.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Switch } from "../../ui/switch.tsx";



/**
 * @description
 * What of the game shows over the screen, in three switches: its own HUD as one, the chat and the list of kills.
 * It is one setting for every project, so what is switched shows on the canvas behind at once.
 *
 * @returns The rendered switches
 */
function HudSwitches(): JSX.Element {
  const hud = useSettingsStore(state => state.settings.hud);
  const id = useId();
  const switches: ReadonlyArray<readonly [label: string, isOn: boolean, set: (isOn: boolean) => void]> = [
    ["HUD", isGameHudShown(hud), showGameHud],
    ["Chat", hud.parts.chat, isOn => showHudPart(EHudPart.CHAT, isOn)],
    ["Kill list", hud.parts.kills, isOn => showHudPart(EHudPart.KILLS, isOn)],
  ];

  return (
    <div className="flex min-h-6 flex-wrap items-center gap-x-6 gap-y-1">
      {switches.map(([label, isOn, set]) => (
        <div key={label} className="flex h-6 items-center whitespace-nowrap">
          <label htmlFor={`${id}-${label}`} className="cursor-pointer pe-2">{label}</label>
          <Switch id={`${id}-${label}`} aria-label={label} checked={isOn} onCheckedChange={set} />
        </div>
      ))}
    </div>
  );
}

export default HudSwitches;
