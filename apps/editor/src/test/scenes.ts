import type { IScene } from "../core/types/background.type.ts";



/**
 * @description
 * Two pictures of San Andreas as the tests know them, in the place of the ones the editor comes with.
 * Those can be taken out, all of them or one, and every test still says what the editor does with those that are there.
 */
export const TEST_SCENES: ReadonlyArray<IScene> = [
  { name: "desert", title: "Desert", words: "sand" },
  { name: "base", title: "Desert base", words: "room" },
];
