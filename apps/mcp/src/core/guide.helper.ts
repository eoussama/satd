import guide from "../../../../docs/ai.md?raw";



/**
 * @description
 * What the guide for AI chats has that is not for an AI with tools: how it begins, and how to answer
 */
const TITLE = "# Writing TextDraw screens as text";
const FIRST = "## The screen";
const LAST = "## When you answer";

/**
 * @description
 * How the guide begins for an AI with tools
 */
const BEGINNING = `${TITLE}

You design what players see on the screen of a SA-MP or open.mp server, the multiplayer mods of GTA San Andreas. Such a screen is made of TextDraws: texts, boxes, pictures of the game and views of its models, each at a fixed place. You write them in the format below, in .tds files beside the person's scripts. Write no property that is not listed here.
`;

/**
 * @description
 * How it ends for one
 */
const ENDING = `## How to work

- Write the whole screen with \`write_screen\`, and look at the picture it gives back as a designer would: is anything cut off, crowded, uneven or hard to read? Mend it and look again. Two or three rounds are usual.
- For a change of a screen that is there, change only what was asked for and leave the rest as it is: names, order, comments, groups and named values. \`look_at_screen\` shows a part close up with \`area\`.
- \`measure_text\` tells how wide a text really is, and which letter size fits a place. Do not count letters where it matters.
- \`find\` has the names of the pictures, the models and the colors of the game.
- To rebuild a screenshot, write a first try, then follow \`compare_with_picture\` until nothing more is off.
- \`start_from_template\` gives a whole screen to begin with: login, shop, inventory, speedometer, stats, scoreboard, dialog, phone.
- The code is made of the screen with \`export_pawn\`. Never write or change the code of a TextDraw by hand: change the screen and export it again.
- \`open_in_editor\` opens the screen in the person's browser, where they can change all of it by hand. Offer it once the screen stands.
- Lines that start with \`prefab\`, \`part\`, \`own\` and \`@settings\` tie a group to what the person saved or the editor lays out. Leave them, and write none.
- \`piece-names: "card_*";\` in a ready-made group says how its TextDraws are called, where that is not after the group. Keep it.
`;

/**
 * @description
 * Make the guide for an AI that has the tools of this server: the one for AI chats of docs/ai.md, with another beginning and another end
 *
 * @returns The guide
 */
export function buildGuide(): string {
  return `${BEGINNING}\n${guide.slice(guide.indexOf(FIRST), guide.indexOf(LAST))}${ENDING}`;
}
