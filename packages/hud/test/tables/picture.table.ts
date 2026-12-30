import type { IScreen } from "@satd/layout";

import type { THudClient, TLetterSize } from "../../src/index.ts";
import type { TEdges } from "./game.table.ts";

import { EHudClient } from "../../src/index.ts";



/**
 * @description
 * What was measured in a picture of the running game
 */
export interface IPictureRow {

  /**
   * @description
   * What the picture goes by
   */
  readonly picture: string;

  /**
   * @description
   * The screen it is of
   */
  readonly screen: IScreen;

  /**
   * @description
   * The client whose map it shows
   */
  readonly client: THudClient;

  /**
   * @description
   * The outer edge of the black of the ring around the map, fitted to it, so it has a fraction
   */
  readonly ring?: TEdges;

  /**
   * @description
   * The first and the last pixel of the bar of the health, across and down
   */
  readonly health?: TEdges;

  /**
   * @description
   * The first and the last pixel of the bar of the armour, across and down
   */
  readonly armour?: TEdges;
}

/**
 * @description
 * What was measured in pictures of the running game that others took of it, on 13 sizes of screen. Only the numbers are kept.
 * The picture graphfunc lacks its first row of pixels, which its numbers make up for.
 */
export const PICTURE_ROWS: ReadonlyArray<IPictureRow> = [
  { picture: "train-as-truck", screen: { width: 640, height: 480 }, client: EHudClient.STRETCHED, ring: [36.5, 365.1, 137.3, 453.3] },
  { picture: "garages", screen: { width: 640, height: 480 }, client: EHudClient.STRETCHED, health: [547, 71, 607, 79] },
  { picture: "Cng_6 0.1b", screen: { width: 640, height: 480 }, client: EHudClient.STRETCHED, ring: [36.7, 364.2, 137.5, 453.9] },
  { picture: "LSGYM", screen: { width: 800, height: 600 }, client: EHudClient.CURRENT, ring: [45.6, 455.6, 172, 567.4], health: [683, 89, 759, 100] },
  { picture: "velo", screen: { width: 800, height: 600 }, client: EHudClient.STRETCHED, ring: [45.1, 455.6, 172.4, 567.8], health: [683, 89, 759, 100] },
  { picture: "ACNR 043", screen: { width: 1024, height: 768 }, client: EHudClient.CURRENT, ring: [58.2, 583.4, 220.1, 726.3], health: [874, 114, 972, 128] },
  { picture: "ACNR 002", screen: { width: 1024, height: 768 }, client: EHudClient.CURRENT, health: [874, 114, 972, 128] },
  { picture: "4-dragons", screen: { width: 1024, height: 768 }, client: EHudClient.CURRENT, ring: [57.6, 582.4, 220.7, 727], health: [874, 114, 972, 128] },
  { picture: "seaways, AA", screen: { width: 1440, height: 900 }, client: EHudClient.STRETCHED, ring: [80.6, 682.6, 310.7, 851.9] },
  { picture: "CTF 010, R2", screen: { width: 1440, height: 900 }, client: EHudClient.STRETCHED, ring: [81.5, 683.3, 310, 851.6], health: [1229, 134, 1367, 151] },
  { picture: "Debug2/3", screen: { width: 1680, height: 1050 }, client: EHudClient.STRETCHED, ring: [96.5, 798.2, 360.3, 992.4], health: [1434, 157, 1595, 177] },
  { picture: "crl2, DL", screen: { width: 1920, height: 1200 }, client: EHudClient.DL, ring: [98.4, 888.5, 365.3, 1128.2], health: [1639, 179, 1823, 202], armour: [1638, 120, 1823, 143] },
  { picture: "ai-chatbot", screen: { width: 1280, height: 768 }, client: EHudClient.STRETCHED, ring: [73.2, 583.6, 274.8, 726.1], health: [1093, 114, 1215, 128] },
  { picture: "DYOMP", screen: { width: 1280, height: 720 }, client: EHudClient.STRETCHED, health: [1093, 107, 1215, 120] },
  { picture: "ChoraNaum", screen: { width: 1360, height: 768 }, client: EHudClient.STRETCHED, ring: [77.3, 583.3, 292.3, 726.4], health: [1161, 114, 1291, 128] },
  { picture: "time-and-date", screen: { width: 1366, height: 768 }, client: EHudClient.STRETCHED, health: [1166, 114, 1297, 128] },
  { picture: "Asiania 090", screen: { width: 1366, height: 768 }, client: EHudClient.STRETCHED, ring: [77.1, 582.6, 294, 726.8], armour: [1165, 77, 1296, 91] },
  { picture: "graphfunc", screen: { width: 1600, height: 900 }, client: EHudClient.STRETCHED, ring: [89.8, 683.1, 344.2, 851.4], health: [1366, 134, 1519, 151], armour: [1365, 90, 1519, 107] },
  { picture: "samp-hack", screen: { width: 1920, height: 1080 }, client: EHudClient.STRETCHED, ring: [109.9, 820.9, 412.2, 1021], health: [1639, 161, 1823, 181] },
  { picture: "chronicles 06, DL", screen: { width: 1920, height: 1080 }, client: EHudClient.DL, ring: [87.5, 798.6, 329.7, 1017], health: [1640, 162, 1823, 181] },
  { picture: "wild-west 10, DL", screen: { width: 1920, height: 1080 }, client: EHudClient.DL, ring: [87.6, 798.9, 329.5, 1016.3] },
  { picture: "Custom-Vehicle", screen: { width: 1760, height: 990 }, client: EHudClient.DL, ring: [80.9, 732.8, 301.6, 931], health: [1502, 148, 1671, 166] },
  { picture: "libsamp, R5 replacement", screen: { width: 2560, height: 1440 }, client: EHudClient.STRETCHED, ring: [146.6, 1094.4, 549.3, 1361.3], health: [2185, 215, 2431, 243] },
  { picture: "neufox off", screen: { width: 2560, height: 1440 }, client: EHudClient.STRETCHED, ring: [146.2, 1094.4, 549.6, 1361.4] },
  { picture: "American Wasteland", screen: { width: 2560, height: 1440 }, client: EHudClient.STRETCHED, health: [2185, 215, 2431, 242] },
  { picture: "NPC-bare-test, DL", screen: { width: 2560, height: 1440 }, client: EHudClient.DL, ring: [117, 1065.1, 439.3, 1354.5], health: [2186, 216, 2431, 242], armour: [2185, 145, 2431, 171] },
  { picture: "SampVoice-Plus", screen: { width: 1920, height: 1080 }, client: EHudClient.CURRENT, ring: [87.7, 799, 334.3, 1031.7], health: [1639, 161, 1823, 181] },
];

/**
 * @description
 * How far one line of the chat is from the next in pictures of the running game, in pixels
 */
export const CHAT_STEPS: ReadonlyArray<readonly [screen: IScreen, step: number]> = [
  [{ width: 800, height: 600 }, 15],
  [{ width: 1024, height: 768 }, 17],
  [{ width: 1280, height: 720 }, 17],
  [{ width: 1366, height: 768 }, 17],
  [{ width: 1440, height: 900 }, 19],
  [{ width: 1680, height: 1050 }, 20],
  [{ width: 1920, height: 1080 }, 20],
  [{ width: 1920, height: 1200 }, 20],
];

/**
 * @description
 * What was measured of the client's interface in single pictures of the running game: the line a player types in with the bar beside the chat
 * and what is dragged on it, for a chat of ten lines
 */
export const TYPING_SEEN: ReadonlyArray<{ readonly screen: IScreen; readonly box: TEdges; readonly bar: TEdges }> = [
  { screen: { width: 1280, height: 768 }, box: [40, 197, 808, 241], bar: [10, 40, 30, 150] },
  { screen: { width: 1920, height: 1080 }, box: [40, 230, 840, 274], bar: [10, 40, 30, 180] },
];

/**
 * @description
 * Where the fifth row of the list of kills is in pictures of the running game: where the name of the killer ends, and the black square where it was measured
 */
export const KILLS_SEEN: ReadonlyArray<{ readonly screen: IScreen; readonly killerEnds: number; readonly square?: TEdges }> = [
  { screen: { width: 1024, height: 768 }, killerEnds: 833, square: [841, 355, 863, 379] },
  { screen: { width: 1366, height: 768 }, killerEnds: 1175 },
  { screen: { width: 1440, height: 900 }, killerEnds: 1236, square: [1244, 395, 1266, 419] },
  { screen: { width: 1920, height: 1080 }, killerEnds: 1596 },
];

/**
 * @description
 * How many pixels nearer the letters of a pair stand in pictures of the running game than each would alone: in the chat and the dialogs,
 * which cut what the font says to whole pixels, and in the list of kills, which rounds it
 */
export const PAIRS_SEEN: ReadonlyArray<{ readonly size: TLetterSize; readonly inKills: boolean; readonly pair: string; readonly nearer: number }> = [
  { size: 11, inKills: false, pair: "Yo", nearer: 0 },
  { size: 11, inKills: false, pair: "To", nearer: 0 },
  { size: 11, inKills: false, pair: "Ta", nearer: 0 },
  { size: 11, inKills: false, pair: "Tr", nearer: 0 },
  { size: 13, inKills: false, pair: "TA", nearer: 0 },
  { size: 15, inKills: false, pair: "Yo", nearer: 1 },
  { size: 15, inKills: false, pair: "Tc", nearer: 1 },
  { size: 17, inKills: false, pair: "Yo", nearer: 1 },
  { size: 17, inKills: false, pair: "Ta", nearer: 1 },
  { size: 11, inKills: true, pair: "Tr", nearer: 1 },
  { size: 11, inKills: true, pair: "Te", nearer: 1 },
  { size: 11, inKills: true, pair: "Vo", nearer: 1 },
  { size: 11, inKills: true, pair: "PA", nearer: 1 },
];

/**
 * @description
 * How far right of the pen the first pixels of some letters are in pictures of the running game, at 11 pixels to the em.
 * They are the ones that are easily a pixel off: every one was seen in the pictures of several makers.
 */
export const LETTER_STARTS_SEEN: ReadonlyArray<readonly [character: string, left: number]> = [["d", -1], ["T", -1], ["L", 0], ["N", -1], ["[", -1]];

/**
 * @description
 * How two texts stand in a picture of the running game at 800 by 600, whose letters have 10 pixels to the em and hard edges:
 * where each run of colored pixels starts and how long it is, row by row from the top of a capital on, counted from where the text starts
 */
export const HARD_TEXTS_SEEN: ReadonlyArray<{ readonly text: string; readonly rows: ReadonlyArray<ReadonlyArray<readonly [start: number, length: number]>> }> = [
  {
    text: "Chat Bubble",
    rows: [
      [[2, 3], [7, 1], [19, 1], [26, 4], [38, 1], [44, 1], [50, 1]],
      [[1, 1], [5, 1], [7, 1], [19, 1], [26, 1], [30, 1], [38, 1], [44, 1], [50, 1]],
      [[1, 1], [7, 4], [13, 4], [19, 2], [26, 1], [30, 1], [32, 1], [36, 1], [38, 4], [44, 4], [50, 1], [54, 3]],
      [[1, 1], [7, 1], [11, 1], [17, 1], [19, 1], [26, 4], [32, 1], [36, 1], [38, 1], [42, 1], [44, 1], [48, 1], [50, 1], [53, 1], [57, 1]],
      [[1, 1], [7, 1], [11, 1], [14, 4], [19, 1], [26, 1], [30, 1], [32, 1], [36, 1], [38, 1], [42, 1], [44, 1], [48, 1], [50, 1], [53, 5]],
      [[1, 1], [5, 1], [7, 1], [11, 1], [13, 1], [17, 1], [19, 1], [26, 1], [30, 1], [32, 1], [36, 1], [38, 1], [42, 1], [44, 1], [48, 1], [50, 1], [53, 1]],
      [[2, 3], [7, 1], [11, 1], [14, 4], [19, 2], [26, 4], [33, 4], [38, 4], [44, 4], [50, 1], [54, 4]],
    ],
  },
  {
    text: "Ted (0)",
    rows: [
      [[0, 5], [15, 1], [21, 1], [24, 3], [30, 1]],
      [[2, 1], [15, 1], [20, 1], [23, 1], [27, 1], [31, 1]],
      [[2, 1], [6, 3], [12, 4], [20, 1], [23, 1], [27, 1], [31, 1]],
      [[2, 1], [5, 1], [9, 1], [11, 1], [15, 1], [20, 1], [23, 1], [27, 1], [31, 1]],
      [[2, 1], [5, 5], [11, 1], [15, 1], [20, 1], [23, 1], [27, 1], [31, 1]],
      [[2, 1], [5, 1], [11, 1], [15, 1], [20, 1], [23, 1], [27, 1], [31, 1]],
      [[2, 1], [6, 4], [12, 4], [20, 1], [24, 3], [31, 1]],
      [[20, 1], [31, 1]],
      [[21, 1], [30, 1]],
    ],
  },
];
