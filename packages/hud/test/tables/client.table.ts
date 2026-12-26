import type { IScreen } from "@satd/layout";

import type { TEdges } from "./game.table.ts";



/**
 * @description
 * What the rules give for the interface of the client on one screen
 */
export interface IClientRow {

  /**
   * @description
   * The screen
   */
  readonly screen: IScreen;

  /**
   * @description
   * The chat: how many pixels its letters have to the em, how far a line is from the next, how thick the outline is,
   * and where the pen ends after SAMPLE_LINE
   */
  readonly chat: { readonly size: number; readonly step: number; readonly outline: number; readonly end: number };

  /**
   * @description
   * What shows while a player types, for a chat of so many lines: the frame around the line, the bar beside the chat, and what is dragged on it
   */
  readonly pages: ReadonlyArray<{ readonly page: number; readonly box: TEdges; readonly bar: TEdges; readonly thumb: TEdges }>;

  /**
   * @description
   * The list of kills: how many pixels its letters have to the em, and of each row the top, where the name of the killer ends,
   * where that of the victim starts, and the edges of the black square
   */
  readonly kills: { readonly size: number; readonly rows: ReadonlyArray<ReadonlyArray<number>> };
}

/**
 * @description
 * A line of 72 characters, after which the client breaks what a player says
 */
export const SAMPLE_LINE = "Use /cmds and /help for more information about our server and to kick of";

/**
 * @description
 * The interface of the client on every screen the editor offers, worked out apart from this package by those who read the rules
 * and held them to pictures of the running game. See "How this is known" in docs/rendering/hud.md.
 */
export const CLIENT_ROWS: ReadonlyArray<IClientRow> = [
  {
    screen: { width: 640, height: 480 },
    chat: { size: 11, step: 15, outline: 1, end: 448 },
    pages: [
      { page: 10, box: [40, 175, 424, 219], bar: [10, 40, 30, 130], thumb: [10, 102, 30, 110] },
      { page: 15, box: [40, 250, 424, 294], bar: [10, 40, 30, 205], thumb: [10, 167, 30, 185] },
      { page: 20, box: [40, 325, 424, 369], bar: [10, 40, 30, 280], thumb: [10, 220, 30, 260] },
    ],
    kills: { size: 10, rows: [[144, 458, 493, 465, 140, 487, 164], [173, 458, 493, 465, 169, 487, 193], [202, 458, 493, 465, 198, 487, 222], [231, 458, 493, 465, 227, 487, 251], [260, 458, 493, 465, 256, 487, 280]] },
  },
  {
    screen: { width: 800, height: 600 },
    chat: { size: 11, step: 15, outline: 1, end: 448 },
    pages: [
      { page: 10, box: [40, 175, 520, 219], bar: [10, 40, 30, 130], thumb: [10, 102, 30, 110] },
      { page: 15, box: [40, 250, 520, 294], bar: [10, 40, 30, 205], thumb: [10, 167, 30, 185] },
      { page: 20, box: [40, 325, 520, 369], bar: [10, 40, 30, 280], thumb: [10, 220, 30, 260] },
    ],
    kills: { size: 10, rows: [[180, 618, 653, 625, 176, 647, 200], [209, 618, 653, 625, 205, 647, 229], [238, 618, 653, 625, 234, 647, 258], [267, 618, 653, 625, 263, 647, 287], [296, 618, 653, 625, 292, 647, 316]] },
  },
  {
    screen: { width: 1024, height: 768 },
    chat: { size: 13, step: 17, outline: 1, end: 505 },
    pages: [
      { page: 10, box: [40, 197, 654, 241], bar: [10, 40, 30, 150], thumb: [10, 122, 30, 130] },
      { page: 15, box: [40, 282, 654, 326], bar: [10, 40, 30, 235], thumb: [10, 192, 30, 215] },
      { page: 20, box: [40, 367, 654, 411], bar: [10, 40, 30, 320], thumb: [10, 252, 30, 300] },
    ],
    kills: { size: 11, rows: [[230, 833, 871, 841, 227, 863, 251], [262, 833, 871, 841, 259, 863, 283], [294, 833, 871, 841, 291, 863, 315], [326, 833, 871, 841, 323, 863, 347], [358, 833, 871, 841, 355, 863, 379]] },
  },
  {
    screen: { width: 1280, height: 720 },
    chat: { size: 13, step: 17, outline: 1, end: 505 },
    pages: [
      { page: 10, box: [40, 197, 808, 241], bar: [10, 40, 30, 150], thumb: [10, 122, 30, 130] },
      { page: 15, box: [40, 282, 808, 326], bar: [10, 40, 30, 235], thumb: [10, 192, 30, 215] },
      { page: 20, box: [40, 367, 808, 411], bar: [10, 40, 30, 320], thumb: [10, 252, 30, 300] },
    ],
    kills: { size: 11, rows: [[216, 1089, 1127, 1097, 213, 1119, 237], [248, 1089, 1127, 1097, 245, 1119, 269], [280, 1089, 1127, 1097, 277, 1119, 301], [312, 1089, 1127, 1097, 309, 1119, 333], [344, 1089, 1127, 1097, 341, 1119, 365]] },
  },
  {
    screen: { width: 1280, height: 800 },
    chat: { size: 13, step: 17, outline: 1, end: 505 },
    pages: [
      { page: 10, box: [40, 197, 808, 241], bar: [10, 40, 30, 150], thumb: [10, 122, 30, 130] },
      { page: 15, box: [40, 282, 808, 326], bar: [10, 40, 30, 235], thumb: [10, 192, 30, 215] },
      { page: 20, box: [40, 367, 808, 411], bar: [10, 40, 30, 320], thumb: [10, 252, 30, 300] },
    ],
    kills: { size: 11, rows: [[240, 1089, 1127, 1097, 237, 1119, 261], [272, 1089, 1127, 1097, 269, 1119, 293], [304, 1089, 1127, 1097, 301, 1119, 325], [336, 1089, 1127, 1097, 333, 1119, 357], [368, 1089, 1127, 1097, 365, 1119, 389]] },
  },
  {
    screen: { width: 1366, height: 768 },
    chat: { size: 13, step: 17, outline: 2, end: 505 },
    pages: [
      { page: 10, box: [40, 197, 840, 241], bar: [10, 40, 30, 150], thumb: [10, 122, 30, 130] },
      { page: 15, box: [40, 282, 840, 326], bar: [10, 40, 30, 235], thumb: [10, 192, 30, 215] },
      { page: 20, box: [40, 367, 840, 411], bar: [10, 40, 30, 320], thumb: [10, 252, 30, 300] },
    ],
    kills: { size: 11, rows: [[230, 1175, 1213, 1183, 227, 1205, 251], [262, 1175, 1213, 1183, 259, 1205, 283], [294, 1175, 1213, 1183, 291, 1205, 315], [326, 1175, 1213, 1183, 323, 1205, 347], [358, 1175, 1213, 1183, 355, 1205, 379]] },
  },
  {
    screen: { width: 1440, height: 900 },
    chat: { size: 15, step: 19, outline: 2, end: 556 },
    pages: [
      { page: 10, box: [40, 219, 840, 263], bar: [10, 40, 30, 170], thumb: [10, 141, 30, 150] },
      { page: 15, box: [40, 314, 840, 358], bar: [10, 40, 30, 265], thumb: [10, 217, 30, 245] },
      { page: 20, box: [40, 409, 840, 453], bar: [10, 40, 30, 360], thumb: [10, 284, 30, 340] },
    ],
    kills: { size: 11, rows: [[270, 1236, 1274, 1244, 267, 1266, 291], [302, 1236, 1274, 1244, 299, 1266, 323], [334, 1236, 1274, 1244, 331, 1266, 355], [366, 1236, 1274, 1244, 363, 1266, 387], [398, 1236, 1274, 1244, 395, 1266, 419]] },
  },
  {
    screen: { width: 1680, height: 1050 },
    chat: { size: 17, step: 20, outline: 2, end: 618 },
    pages: [
      { page: 10, box: [40, 230, 840, 274], bar: [10, 40, 30, 180], thumb: [10, 150, 30, 160] },
      { page: 15, box: [40, 330, 840, 374], bar: [10, 40, 30, 280], thumb: [10, 230, 30, 260] },
      { page: 20, box: [40, 430, 840, 474], bar: [10, 40, 30, 380], thumb: [10, 300, 30, 360] },
    ],
    kills: { size: 11, rows: [[315, 1416, 1454, 1424, 312, 1446, 336], [347, 1416, 1454, 1424, 344, 1446, 368], [379, 1416, 1454, 1424, 376, 1446, 400], [411, 1416, 1454, 1424, 408, 1446, 432], [443, 1416, 1454, 1424, 440, 1446, 464]] },
  },
  {
    screen: { width: 1920, height: 1080 },
    chat: { size: 17, step: 20, outline: 2, end: 618 },
    pages: [
      { page: 10, box: [40, 230, 840, 274], bar: [10, 40, 30, 180], thumb: [10, 150, 30, 160] },
      { page: 15, box: [40, 330, 840, 374], bar: [10, 40, 30, 280], thumb: [10, 230, 30, 260] },
      { page: 20, box: [40, 430, 840, 474], bar: [10, 40, 30, 380], thumb: [10, 300, 30, 360] },
    ],
    kills: { size: 11, rows: [[324, 1596, 1634, 1604, 321, 1626, 345], [356, 1596, 1634, 1604, 353, 1626, 377], [388, 1596, 1634, 1604, 385, 1626, 409], [420, 1596, 1634, 1604, 417, 1626, 441], [452, 1596, 1634, 1604, 449, 1626, 473]] },
  },
  {
    screen: { width: 1920, height: 1200 },
    chat: { size: 17, step: 20, outline: 2, end: 618 },
    pages: [
      { page: 10, box: [40, 230, 840, 274], bar: [10, 40, 30, 180], thumb: [10, 150, 30, 160] },
      { page: 15, box: [40, 330, 840, 374], bar: [10, 40, 30, 280], thumb: [10, 230, 30, 260] },
      { page: 20, box: [40, 430, 840, 474], bar: [10, 40, 30, 380], thumb: [10, 300, 30, 360] },
    ],
    kills: { size: 11, rows: [[360, 1596, 1634, 1604, 357, 1626, 381], [392, 1596, 1634, 1604, 389, 1626, 413], [424, 1596, 1634, 1604, 421, 1626, 445], [456, 1596, 1634, 1604, 453, 1626, 477], [488, 1596, 1634, 1604, 485, 1626, 509]] },
  },
  {
    screen: { width: 2560, height: 1080 },
    chat: { size: 17, step: 20, outline: 2, end: 618 },
    pages: [
      { page: 10, box: [40, 230, 840, 274], bar: [10, 40, 30, 180], thumb: [10, 150, 30, 160] },
      { page: 15, box: [40, 330, 840, 374], bar: [10, 40, 30, 280], thumb: [10, 230, 30, 260] },
      { page: 20, box: [40, 430, 840, 474], bar: [10, 40, 30, 380], thumb: [10, 300, 30, 360] },
    ],
    kills: { size: 11, rows: [[324, 2076, 2114, 2084, 321, 2106, 345], [356, 2076, 2114, 2084, 353, 2106, 377], [388, 2076, 2114, 2084, 385, 2106, 409], [420, 2076, 2114, 2084, 417, 2106, 441], [452, 2076, 2114, 2084, 449, 2106, 473]] },
  },
  {
    screen: { width: 2560, height: 1440 },
    chat: { size: 17, step: 20, outline: 2, end: 618 },
    pages: [
      { page: 10, box: [40, 230, 840, 274], bar: [10, 40, 30, 180], thumb: [10, 150, 30, 160] },
      { page: 15, box: [40, 330, 840, 374], bar: [10, 40, 30, 280], thumb: [10, 230, 30, 260] },
      { page: 20, box: [40, 430, 840, 474], bar: [10, 40, 30, 380], thumb: [10, 300, 30, 360] },
    ],
    kills: { size: 11, rows: [[432, 2076, 2114, 2084, 429, 2106, 453], [464, 2076, 2114, 2084, 461, 2106, 485], [496, 2076, 2114, 2084, 493, 2106, 517], [528, 2076, 2114, 2084, 525, 2106, 549], [560, 2076, 2114, 2084, 557, 2106, 581]] },
  },
  {
    screen: { width: 3440, height: 1440 },
    chat: { size: 17, step: 20, outline: 2, end: 618 },
    pages: [
      { page: 10, box: [40, 230, 840, 274], bar: [10, 40, 30, 180], thumb: [10, 150, 30, 160] },
      { page: 15, box: [40, 330, 840, 374], bar: [10, 40, 30, 280], thumb: [10, 230, 30, 260] },
      { page: 20, box: [40, 430, 840, 474], bar: [10, 40, 30, 380], thumb: [10, 300, 30, 360] },
    ],
    kills: { size: 11, rows: [[432, 2736, 2774, 2744, 429, 2766, 453], [464, 2736, 2774, 2744, 461, 2766, 485], [496, 2736, 2774, 2744, 493, 2766, 517], [528, 2736, 2774, 2744, 525, 2766, 549], [560, 2736, 2774, 2744, 557, 2766, 581]] },
  },
  {
    screen: { width: 3840, height: 2160 },
    chat: { size: 17, step: 20, outline: 2, end: 618 },
    pages: [
      { page: 10, box: [40, 230, 840, 274], bar: [10, 40, 30, 180], thumb: [10, 150, 30, 160] },
      { page: 15, box: [40, 330, 840, 374], bar: [10, 40, 30, 280], thumb: [10, 230, 30, 260] },
      { page: 20, box: [40, 430, 840, 474], bar: [10, 40, 30, 380], thumb: [10, 300, 30, 360] },
    ],
    kills: { size: 11, rows: [[648, 3036, 3074, 3044, 645, 3066, 669], [680, 3036, 3074, 3044, 677, 3066, 701], [712, 3036, 3074, 3044, 709, 3066, 733], [744, 3036, 3074, 3044, 741, 3066, 765], [776, 3036, 3074, 3044, 773, 3066, 797]] },
  },
];
