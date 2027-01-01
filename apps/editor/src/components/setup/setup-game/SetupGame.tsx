import type { JSX } from "react";

import { EHudPart } from "@satd/hud";
import { t } from "@satd/language";
import { HUD_CLIENT_HINTS, HUD_CLIENT_OPTIONS } from "../../../core/consts/hud.const.ts";
import { showHudPart } from "../../../core/hud/parts.helper.ts";
import { isGameHudShown, showGameHud } from "../../../core/setup/choice.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import SelectProperty from "../../properties/select-property/SelectProperty.tsx";
import BackgroundTiles from "../background-tiles/BackgroundTiles.tsx";
import ServerCards from "../server-cards/ServerCards.tsx";
import SetupRow from "../setup-row/SetupRow.tsx";
import SwitchList from "../switch-list/SwitchList.tsx";



/**
 * @description
 * The second step of the setup, what is written for and what is seen around the TextDraws: the server the code of new projects is for,
 * what lies behind their TextDraws, what of the game shows over the screen, in three switches, its own HUD as one, and the client it shows as.
 * Each is filled in with what the settings say, is in force as it is picked, and is a setting like any other. The last two are of the editor and not of a project,
 * so they show in every one.
 *
 * @returns The rendered rows
 */
function SetupGame(): JSX.Element {
  const hud = useSettingsStore(state => state.settings.hud);

  return (
    <>
      <SetupRow label={t("setup.setupGame.server")} hint={t("setup.whatTheCodeOfNewProjectsIs")} isWide>
        <ServerCards />
      </SetupRow>

      <SetupRow label={t("setup.setupGame.background")} hint={t("setup.behindTheTextdrawsOfNewProjects")} isWide>
        <BackgroundTiles />
      </SetupRow>

      <SetupRow label={t("setup.whatTheGameShows")} hint={t("setup.overTheScreenToLayThingsOut")}>
        <SwitchList
          items={[
            { label: "HUD", isOn: isGameHudShown(hud), set: showGameHud },
            { label: t("setup.setupGame.chat"), isOn: hud.parts.chat, set: isOn => showHudPart(EHudPart.CHAT, isOn) },
            { label: t("setup.setupGame.killList"), isOn: hud.parts.kills, set: isOn => showHudPart(EHudPart.KILLS, isOn) },
          ]}
        />
      </SetupRow>

      <SetupRow label={t("setup.setupGame.client")} hint={HUD_CLIENT_HINTS[hud.client]}>
        <div className="flex w-40 *:data-[slot=select-trigger]:h-7 *:data-[slot=select-trigger]:pe-2 *:data-[slot=select-trigger]:text-sm">
          <SelectProperty title={t("setup.setupGame.client")} value={hud.client} options={HUD_CLIENT_OPTIONS} onChange={client => useSettingsStore.getState().setHud({ client })} />
        </div>
      </SetupRow>
    </>
  );
}

export default SetupGame;
