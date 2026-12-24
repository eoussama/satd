import type { IFontFingerprint } from "../types/index.ts";



/**
 * @description
 * The fingerprints of the two tables of the stock data/fonts.dat, that of GTA San Andreas 1.0 for PC,
 * the file whose SHA-256 starts with 0b6ecb4493b0261e.
 * They were taken from that file, which is Rockstar's and is not part of this project, and neither are its widths:
 * a fingerprint tells that font data is the stock one without holding it.
 * The two sums are the ones the reference on the game's files gives.
 */
export const STOCK_FONT_FINGERPRINTS: readonly [IFontFingerprint, IFontFingerprint] = [
  { sum: 4479, hash: 0x7D9C6F6F },
  { sum: 3906, hash: 0xCC16BC99 },
];
