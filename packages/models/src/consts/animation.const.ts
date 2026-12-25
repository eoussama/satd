import type { IAnimationGroup } from "../types/index.ts";



/**
 * @description
 * The place of the idle animation in the list of an animation group, counted from 0.
 * It is the one the game starts on a skin when it gives a ped its model.
 * See "Which animation" in docs/models.md.
 */
export const IDLE_ANIMATION_PLACE = 3;

/**
 * @description
 * The animation group of the player, which the game has built in and which no file lists.
 * Skin 0 is defined with it, and so is every custom skin that a server makes on skin 0.
 * The game has more groups built in, for weapons, vehicles and scenes, and no skin is defined with any of them.
 */
export const PLAYER_ANIMATION_GROUP: IAnimationGroup = {
  name: "player",
  fileName: "ped",
  animations: ["walk_player", "run_player", "SPRINT_civi", "IDLE_STANCE", "roadcross", "walk_start"],
};
