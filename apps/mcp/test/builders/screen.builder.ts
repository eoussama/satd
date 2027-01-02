import type { IPaintedScreen, IReadScreen } from "../../src/types/index.ts";

import { createStandIn } from "../../src/core/game.helper.ts";
import { paintScreen } from "../../src/core/paint.helper.ts";
import { parseScreen } from "../../src/core/screen.helper.ts";



/**
 * @description
 * What the tests draw with: what stands in for the files of the game
 */
export const STAND_IN = createStandIn();

/**
 * @description
 * A panel with a title, two rows and a button, as an AI writes one
 */
export const BANK = `@name "Bank";

@group bank {
  origin: 200 120;
  shadow: 0;

  @group card { piece: panel 1; piece-place: 0 0 240 140; piece-screen: 1920 1080; piece-settings: "color" #10161F "corner" 8; }

  bank_title { text: "Los Santos Bank"; position: 120 12; letter-size: 0.4 1.6; alignment: center; color: #EEF2F8; }
  cash_label { text: "Cash"; position: 14 46; letter-size: 0.24 1.05; color: #8C98AB; }
  cash { text: "$1,250"; position: 226 46; letter-size: 0.24 1.05; alignment: right; color: #E8B23A; }

  @group take { piece: button 1; piece-place: 14 100 212 26; piece-screen: 1920 1080; piece-settings: "text" "Withdraw" "color" #E8B23A "text-color" #10161F; }
}
`;

/**
 * @description
 * Take a picture of a screen as of the game, with a world behind it that has something in it
 *
 * @param text - The screen, as text
 * @param width - How many pixels wide it is
 * @param height - How many pixels high it is
 * @returns A promise that settles with the picture
 */
export async function takePicture(text: string, width: number = 1280, height: number = 720): Promise<IPaintedScreen> {
  // Blocks of other lights, as of houses, with a smaller unrest all over them.
  const pixels = Uint8Array.from({ length: 320 * 180 * 4 }, (_, index) => {
    const [x, y] = [(index >> 2) % 320, Math.floor((index >> 2) / 320)];

    return index % 4 === 3 ? 255 : 70 + ((x >> 5) * 37 + (y >> 5) * 53) % 90 + (x * 7 + y * 13) % 17;
  });

  return paintScreen(parseScreen(text).document, STAND_IN, { width, height, behind: { width: 320, height: 180, pixels } });
}

/**
 * @description
 * Read a screen that has nothing wrong in its text
 *
 * @param text - The screen, as text
 * @returns The screen
 */
export function read(text: string): IReadScreen {
  return parseScreen(text);
}
