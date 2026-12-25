import type { ITextDraw, TTextDrawInit } from "@satd/model";

import { createTextDraw, EAlignment, EFont, EScope, isTextFont } from "@satd/model";

import { pick, randomColor } from "./scene.builder.ts";



/**
 * @description
 * What the texts of a random document say: words of both sheets, colors, buttons, blanks, and nothing at all
 */
const TEXTS = ["Hello world", "~r~Red ~w~and white", "Up ~u~ or ~d~", "Cross ~x~", "One~n~Two~n~~y~Three", "_", "", "Outlined words", "$1,250,000", "a longer line that wraps in a narrow column"];

/**
 * @description
 * The names of the textures the sprites of a random document show. The last one names a texture no test hands in.
 */
export const SPRITE_NAMES = ["test:picture0", "test:picture1", "test:picture2", "test:picture3", "test:picture4", "test:picture5", "test:picture6", "test:picture7", "test:picture8", "test:picture9", "test:nothing"];

/**
 * @description
 * Make a TextDraw of any kind at random, for a screen the size of the canvas: a text, often with a box, a sprite or a model preview,
 * on the screen or a little off it
 *
 * @param random - The source of random numbers
 * @param id - Its id
 * @param init - What is not left to chance
 * @returns The TextDraw
 */
export function randomTextDraw(random: () => number, id: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  const font = pick(random, [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.SUBTITLES, EFont.SPRITE, EFont.SPRITE, EFont.PREVIEW]);
  const position = { x: random() * 680 - 20, y: random() * 480 - 20 };
  const alignment = pick(random, [EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT]);

  return createTextDraw({
    id,
    name: id,
    font,
    text: pick(random, font === EFont.SPRITE ? SPRITE_NAMES : TEXTS),
    scope: random() < 0.2 ? EScope.PLAYER : EScope.GLOBAL,
    position,
    letterSize: { x: 0.2 + random() * 0.6, y: 0.8 + random() * 2 },
    textSize: isTextFont(font) ? { x: alignment === EAlignment.LEFT ? position.x + 40 + random() * 200 : 0, y: 40 + random() * 200 } : { x: random() * 120 - 20, y: random() * 120 - 20 },
    alignment,
    useBox: random() < 0.4,
    boxColor: randomColor(random),
    color: randomColor(random),
    backgroundColor: randomColor(random),
    outline: pick(random, [0, 0, 1, 2]),
    shadow: pick(random, [0, 1, 2]),
    ...init,
  });
}

/**
 * @description
 * Edit a document at random, in one of the ways an editor does: some TextDraws are moved, one is changed, put somewhere else
 * in the order, added or removed, or an earlier document comes back
 *
 * @param random - The source of random numbers
 * @param textdraws - The TextDraws of the document
 * @param past - The documents before it
 * @param id - The id a TextDraw is given that is added
 * @returns The TextDraws of the document after the edit
 */
export function editDocument(random: () => number, textdraws: ReadonlyArray<ITextDraw>, past: ReadonlyArray<ReadonlyArray<ITextDraw>>, id: string): ReadonlyArray<ITextDraw> {
  const index = Math.floor(random() * textdraws.length);
  const target = textdraws[index];
  const choice = random();

  if (target === undefined || choice < 0.1) {
    return textdraws.toSpliced(index, 0, randomTextDraw(random, id));
  }

  if (choice < 0.5) {
    const by = { x: (random() - 0.5) * (random() < 0.3 ? 300 : 10), y: (random() - 0.5) * 10 };
    const share = pick(random, [0, 0, 0.1, 1]);

    return textdraws.map((textdraw, place) => place === index || random() < share
      ? { ...textdraw, position: { x: Math.fround(textdraw.position.x + by.x), y: Math.fround(textdraw.position.y + by.y) } }
      : textdraw);
  }

  if (choice < 0.75) {
    const { text, color, boxColor, useBox, outline, shadow, letterSize, textSize, scope, font } = randomTextDraw(random, id);
    const others: ReadonlyArray<Partial<ITextDraw>> = [{ text }, { color }, { boxColor, useBox }, { outline, shadow }, { letterSize }, { textSize }, { scope }, { font, text }];

    return textdraws.with(index, { ...target, ...pick(random, others) });
  }

  if (choice < 0.85) {
    return textdraws.toSpliced(index, 1).toSpliced(Math.floor(random() * textdraws.length), 0, target);
  }

  return choice < 0.93 ? textdraws.toSpliced(index, 1) : pick(random, past);
}
