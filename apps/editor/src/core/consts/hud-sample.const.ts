import type { IChatLine, IHudPlayer, IHudWeapon, IKill } from "@satd/hud";

import { FIST_ICON } from "@satd/hud";



/*
 * What the HUD and the chat are painted with, which is loaded with what paints them.
 */

/**
 * @description
 * The weapon that is shown in hand: a rifle, with 250 shots beside the 50 in its clip. Its picture lies with its model, in the archive of models.
 */
export const HUD_RIFLE: IHudWeapon = { icon: "m4:m4icon", ammunition: { spare: 250, clip: 50 } };

/**
 * @description
 * What is shown in hand where the game is known and the picture of the rifle is not: nothing, as every player starts
 */
export const HUD_FIST: IHudWeapon = { icon: FIST_ICON, ammunition: null };

/**
 * @description
 * What the player has whose HUD is shown, but for the weapon: full health, some armour, a round sum, and two stars of six
 */
export const HUD_PLAYER: Omit<IHudPlayer, "weapon"> = {
  health: 100,
  armour: 60,
  money: 25000,
  clock: { hours: 12, minutes: 0 },
  stars: 2,
};

/**
 * @description
 * Colors of the chat: those the client writes its own lines in, and a few a script would use
 */
const COLORS = { client: 0xA9C4E4FF, answer: 0x88AA62FF, version: 0xB9C9BFFF, white: 0xFFFFFFFF, server: 0xFFD166FF, news: 0x7BD88FFF, red: 0xFF6B6BFF, blue: 0x6FC3F7FF, violet: 0xC3A6FFFF } as const;

/**
 * @description
 * What the players of the chat are called, each with the color of the name. They are roles, and nobody's names.
 */
const PLAYERS = {
  rider: { text: "Rider", color: COLORS.blue },
  medic: { text: "Medic", color: COLORS.red },
  pilot: { text: "Pilot", color: COLORS.violet },
  newcomer: { text: "Newcomer", color: COLORS.news },
} as const;

/**
 * @description
 * What the chat says, the oldest line first: as many lines as the longest chat has, so that one of any length is full.
 * The last ones, which every chat shows, have a line as long as a player can write.
 */
export const CHAT_LINES: ReadonlyArray<IChatLine> = [
  { author: null, words: [{ text: "SA-MP ", color: COLORS.white }, { text: "0.3.7", color: COLORS.version }, { text: " Started", color: COLORS.white }] },
  { author: null, words: [{ text: "Connected. Joining the game...", color: COLORS.client }] },
  { author: null, words: [{ text: "Welcome to the server. Have a good time.", color: COLORS.server }] },
  { author: null, words: [{ text: "Type /help to see what you can do here.", color: COLORS.white }] },
  { author: null, words: [{ text: "Newcomer has joined the server.", color: COLORS.news }] },
  { author: PLAYERS.rider, words: [{ text: "hi", color: COLORS.white }] },
  { author: PLAYERS.newcomer, words: [{ text: "hello, where do I get a car?", color: COLORS.white }] },
  { author: PLAYERS.pilot, words: [{ text: "at the dealer, follow the red mark", color: COLORS.white }] },
  { author: null, words: [{ text: "A race starts at the airport in five minutes.", color: COLORS.server }] },
  { author: null, words: [{ text: "Your car was repaired for $200.", color: COLORS.news }] },
  { author: PLAYERS.medic, words: [{ text: "who called an ambulance?", color: COLORS.white }] },
  { author: PLAYERS.rider, words: [{ text: "me, I am on the bridge", color: COLORS.white }] },
  { author: null, words: [{ text: "You need a license to buy this vehicle.", color: COLORS.red }] },
  { author: null, words: [{ text: "Usage: ", color: COLORS.answer }, { text: "/license [boat, car, plane]", color: COLORS.white }] },
  { author: PLAYERS.pilot, words: [{ text: "I can take three of you to the desert, we leave from the airport at noon", color: COLORS.white }] },
  { author: PLAYERS.newcomer, words: [{ text: "wait for me", color: COLORS.white }] },
  { author: null, words: [{ text: "You passed the driving test.", color: COLORS.news }] },
  { author: null, words: [{ text: "The server saves your progress every ten minutes.", color: COLORS.server }] },
  { author: PLAYERS.medic, words: [{ text: "drive safely", color: COLORS.white }] },
  { author: PLAYERS.rider, words: [{ text: "see you there", color: COLORS.white }] },
];

/**
 * @description
 * What the list of kills says, the oldest first: as many as it has rows
 */
export const KILLS: ReadonlyArray<IKill> = [
  { killer: PLAYERS.rider, victim: PLAYERS.pilot },
  { killer: PLAYERS.medic, victim: PLAYERS.newcomer },
  { killer: PLAYERS.pilot, victim: PLAYERS.medic },
  { killer: PLAYERS.newcomer, victim: PLAYERS.rider },
  { killer: PLAYERS.rider, victim: PLAYERS.medic },
];

/**
 * @description
 * How many texels a side of a stand-in for a font sheet has. The game's own have 512.
 */
export const STAND_IN_SHEET = 1024;

/**
 * @description
 * How many texels a side of a stand-in for a picture of the HUD has
 */
export const STAND_IN_PICTURE = 128;
