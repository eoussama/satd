import type { THudClient, THudPart } from "@satd/hud";

import type { IHudGroup, IHudOffer } from "../types/hud.type.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { EHudClient, EHudPart } from "@satd/hud";
import { t } from "@satd/language";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * The parts the game and SA-MP show over a screen, in the order they are offered, by which of the two shows them.
 * Whatever offers them, as a menu, a panel or a bar, lists them from here and runs their commands.
 */
export const HUD_GROUPS: ReadonlyArray<IHudGroup> = [
  {
    name: t("hud.theGame"),
    offers: [
      { part: EHudPart.MAP, title: t("hud.map"), label: t("hud.map"), words: t("hud.radarMinimap"), command: ECommand.TOGGLE_HUD_MAP },
      { part: EHudPart.HEALTH, title: t("hud.healthAndArmor"), label: t("hud.health"), words: t("hud.healthBar"), command: ECommand.TOGGLE_HUD_HEALTH },
      { part: EHudPart.MONEY, title: t("hud.money"), label: t("hud.money"), words: t("hud.cashDollars"), command: ECommand.TOGGLE_HUD_MONEY },
      { part: EHudPart.WEAPON, title: t("hud.weapon"), label: t("hud.weapon"), words: t("hud.gunAmmunitionAmmoFist"), command: ECommand.TOGGLE_HUD_WEAPON },
      { part: EHudPart.CLOCK, title: t("hud.clock"), label: t("hud.clock"), words: t("hud.time"), command: ECommand.TOGGLE_HUD_CLOCK },
      { part: EHudPart.STARS, title: t("hud.wantedStars"), label: t("hud.stars"), words: t("hud.wantedLevelPolice"), command: ECommand.TOGGLE_HUD_STARS },
    ],
  },
  {
    name: "SA-MP",
    offers: [
      { part: EHudPart.CHAT, title: t("common.chat"), label: t("common.chat"), words: t("hud.messagesChatBox"), command: ECommand.TOGGLE_HUD_CHAT },
      { part: EHudPart.KILLS, title: t("common.killList"), label: t("common.killList"), words: t("hud.deathListDeathsKillFeed"), command: ECommand.TOGGLE_HUD_KILLS },
    ],
  },
];

/**
 * @description
 * All the parts, in the order they are offered
 */
export const HUD_OFFERS: ReadonlyArray<IHudOffer> = HUD_GROUPS.flatMap(group => group.offers);

/**
 * @description
 * The clients the parts can be shown as, in the order they are offered
 */
export const HUD_CLIENT_OPTIONS: ReadonlyArray<ISelectOption<THudClient>> = [
  { value: EHudClient.CURRENT, label: "SA-MP 0.3.7" },
  { value: EHudClient.DL, label: "SA-MP 0.3.DL" },
  { value: EHudClient.STRETCHED, label: t("hud.mapStretched") },
];

/**
 * @description
 * Which client each of those is, in a line. They differ in the shape of the map alone.
 */
export const HUD_CLIENT_HINTS: Readonly<Record<THudClient, string>> = {
  [EHudClient.CURRENT]: t("hud.037R3ToR5The"),
  [EHudClient.DL]: t("hud.theMapKeepsItsShapeOnWide"),
  [EHudClient.STRETCHED]: t("hud.theGameAlone037R1"),
};

/**
 * @description
 * The libraries of the archive of models the HUD takes pictures from: the rifle, and the tiles of the map around the player.
 * The browser keeps them like those of the sprites of a document.
 */
export const HUD_LIBRARIES: ReadonlyArray<string> = ["m4", "radar118", "radar119"];

/**
 * @description
 * The parts that lie over every TextDraw: those of SA-MP, which it draws once the game is done with the frame
 */
export const HUD_OVER: ReadonlySet<THudPart> = new Set([EHudPart.CHAT, EHudPart.KILLS]);
