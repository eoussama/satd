import type { IInterfaceFont, TLetterSize } from "../types/index.ts";



/**
 * @description
 * The font of the chat, by how wide a screen has to be at the least. The first that fits is taken.
 * The client asks for a height of 20, 18, 16 or 14, and Windows gives what is here. A height of 20 gives lines of 19.
 */
export const CHAT_FONTS: ReadonlyArray<readonly [width: number, font: IInterfaceFont]> = [
  [1600, { size: 17, line: 19, ascent: 15, roundsPairs: false }],
  [1400, { size: 15, line: 18, ascent: 14, roundsPairs: false }],
  [1024, { size: 13, line: 16, ascent: 13, roundsPairs: false }],
  [0, { size: 11, line: 14, ascent: 11, roundsPairs: false }],
];

/**
 * @description
 * The font of the list of kills, by how wide a screen has to be at the least. The client asks for a height of 14 or 12.
 */
export const KILLS_FONTS: ReadonlyArray<readonly [width: number, font: IInterfaceFont]> = [
  [1024, { size: 11, line: 14, ascent: 11, roundsPairs: true }],
  [0, { size: 10, line: 12, ascent: 10, roundsPairs: true }],
];

/**
 * @description
 * How many units the font has to the em
 */
export const FONT_UNITS = 2048;

/**
 * @description
 * How far each character moves the pen, in units of the font: the characters that move it as far stand together.
 * Liberation Sans Bold and Arimo Bold have the same widths, which is what they were made for.
 */
export const LETTER_WIDTHS: ReadonlyArray<readonly [units: number, characters: string]> = [
  [487, "'"],
  [569, " ,./I\\ijl"],
  [573, "|"],
  [682, "!()-:;[]`ft"],
  [797, "*r{}"],
  [971, "\""],
  [1024, "z"],
  [1139, "#$0123456789J_aceksvxy"],
  [1196, "+<=>^~"],
  [1251, "?FLTZbdghnopqu"],
  [1366, "EPSVXY"],
  [1479, "&ABCDHKNRU"],
  [1593, "GOQw"],
  [1706, "M"],
  [1821, "%m"],
  [1933, "W"],
  [1997, "@"],
];

/**
 * @description
 * How far a character moves the pen that is not among the ones above, in units of the font
 */
export const OTHER_WIDTH = 1139;

/**
 * @description
 * What the hints of Arial add to the width of a letter once it is rounded to whole pixels, by the size of the letters.
 * It is what makes whole lines end on the pixel they end on in the pictures of the game.
 */
export const HINTED_WIDTHS: Readonly<Record<TLetterSize, ReadonlyArray<readonly [pixels: number, characters: string]>>> = {
  10: [[-1, "Ty"], [1, "Mjvw"]],
  11: [[-1, "!%:;BDEFGHKNOQRU"], [1, "MVekmrsw"]],
  13: [[-2, "%"], [-1, "EYZs|"], [1, "Waewx"]],
  15: [[-2, "A"], [-1, "!:;VWZmwy"], [1, "MTev"]],
  17: [[-1, "AIMYZfijlm|"], [1, "%W"]],
};

/**
 * @description
 * How much nearer two letters stand that would leave a gap between them, in units of the font.
 * It comes to whole pixels, so the font has more such pairs, which are left out: that is less than a pixel for them at every size there is.
 */
export const LETTER_PAIRS: ReadonlyArray<readonly [units: number, pairs: ReadonlyArray<string>]> = [
  [-264, ["P,", "P."]],
  [-227, ["F,", "F.", "T,", "T.", "T:", "T;", "Y,", "Y."]],
  [-188, ["AY", "LY", "V,", "V.", "YA"]],
  [-152, ["AT", "AV", "LT", "LV", "PA", "TA", "Ta", "Tc", "Te", "To", "Ts", "Tu", "Tw", "Ty", "VA", "Vo", "Y:", "Y;", "Yo", "Yq", "v,", "v.", "y,", "y."]],
  [-113, ["11", "AW", "FA", "LW", "T-", "Tr", "V-", "V:", "V;", "Va", "Ve", "Vr", "W,", "W.", "WA", "Y-", "Ya", "Ye", "Yp", "Yu", "Yv", "r,", "r."]],
];
