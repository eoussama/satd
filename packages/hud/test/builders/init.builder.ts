import type { IScreen } from "@satd/layout";

import type { IHudInit, IHudPlayer } from "../../src/index.ts";

import { EHudClient } from "../../src/index.ts";



/**
 * @description
 * Create what the HUD is worked out from: a player with something of everything on SA-MP 0.3.7
 *
 * @param player - What the player has that differs from that
 * @param screen - The screen, which is 1920 by 1080 unless given
 * @returns What the HUD is worked out from
 */
export function createInit(player: Partial<IHudPlayer> = {}, screen: IScreen = { width: 1920, height: 1080 }): IHudInit {
  return {
    screen,
    client: EHudClient.CURRENT,
    player: {
      health: 100,
      armour: 50,
      money: 48000,
      clock: { hours: 12, minutes: 30 },
      stars: 2,
      weapon: { icon: "m4:m4icon", ammunition: { spare: 150, clip: 50 } },
      ...player,
    },
  };
}
