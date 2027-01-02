import type { TNullable } from "@eoussama/core";

import type { IGamemodeFunction, IGamemodeNames, IGamemodeScreen } from "../types/index.ts";



/**
 * @description
 * Write the lines between a pair of braces
 *
 * @param head - What stands over them
 * @param body - The lines
 * @param indent - What each of them starts with
 * @returns The lines with their braces
 */
function writeBlock(head: string, body: ReadonlyArray<string>, indent: string): Array<string> {
  return [head, "{", ...body.map(line => line === "" ? "" : `${indent}${line}`), "}"];
}

/**
 * @description
 * What of a player says until when it was a script that took the pointer away, and not the player. Every screen goes by the same, whichever of them was hidden.
 */
const TAKEN = "PointerTaken";

/**
 * @description
 * How long the client may take to tell that it has no pointer anymore, in milliseconds, besides the time of the way there and back
 */
const ANSWER_TIME = 500;

/**
 * @description
 * When the TextDraws of a screen nobody was shown were made, which no variable of a player has
 */
const NEVER = -1;

/**
 * @description
 * Write the variable that has when the TextDraws of the screen were made
 *
 * @param names - The names of the functions, and its own
 * @returns The lines, the first of which is a comment
 */
export function writeMade(names: IGamemodeNames): ReadonlyArray<string> {
  return ["// When its TextDraws were made: whoever saw those from before the script was loaded again is shown these", `static ${names.made} = ${NEVER};`];
}

/**
 * @description
 * Write the function that shows the screen. The TextDraws that are the same for everybody are created as the first player sees them,
 * and those of a player as that player does, so nothing has to be called before it.
 * What a player sees already is left alone. That is kept in a variable of the player, which the server takes away as they leave but not as the script is loaded again,
 * whose TextDraws are others then. So the variable has when they were made, which is never the same twice.
 *
 * @param screen - What the screen is made of
 * @returns The function
 */
function writeShow(screen: IGamemodeScreen): IGamemodeFunction {
  const { global, hoverColor, indent, names, owner, player } = screen;

  return {
    name: names.show,
    parameters: player,
    comment: `// Shows it to a player. Nothing has to be called before.`,
    body: [
      ...writeBlock(`if (GetPVarInt(${player}, "${names.show}") == ${names.made})`, ["return 0;"], indent),
      "",
      ...writeBlock(`if (${names.made} == ${NEVER})`, [`${names.made} = GetTickCount();`, ...global === null ? [] : [`${global.create}();`]], indent),
      "",
      `SetPVarInt(${player}, "${names.show}", ${names.made});`,
      ...global === null ? [] : [`${global.show}(${player});`],
      ...owner === null ? [] : [`${owner.create}(${player});`, `${owner.show}(${player});`],
      ...hoverColor === null ? [] : [`SelectTextDraw(${player}, ${hoverColor});`],
      "return 1;",
    ],
  };
}

/**
 * @description
 * Write the function that hides the screen, which takes away what was created for the player. The client answers that it has no pointer anymore
 * with the very click it sends for the Escape key, and whichever screen shows by then is asked what that was. So it is noted that a script did it.
 *
 * @param screen - What the screen is made of
 * @returns The function
 */
function writeHide(screen: IGamemodeScreen): IGamemodeFunction {
  const { global, hoverColor, indent, names, owner, player } = screen;

  return {
    name: names.hide,
    parameters: player,
    comment: "// Hides it from a player",
    body: [
      ...writeBlock(`if (GetPVarInt(${player}, "${names.show}") != ${names.made})`, ["return 0;"], indent),
      "",
      `DeletePVar(${player}, "${names.show}");`,
      ...global === null ? [] : [`${global.hide}(${player});`],
      ...owner === null ? [] : owner.handles.map(handle => `PlayerTextDrawDestroy(${player}, ${handle});`),
      ...hoverColor === null ? [] : [`SetPVarInt(${player}, "${TAKEN}", GetTickCount() + GetPlayerPing(${player}) + ${ANSWER_TIME});`, `CancelSelectTextDraw(${player});`],
      "return 1;",
    ],
  };
}

/**
 * @description
 * Write a function that is asked what a player clicked. It has a place for what each TextDraw that can be clicked does,
 * and tells the player its name in the chat until something else stands there.
 *
 * @param screen - What the screen is made of
 * @param isOwned - Whether it is asked of the TextDraws of a player, and not of those that are the same for everybody
 * @returns The function, or null where nothing of that kind can be clicked. That of the ones for everybody is there wherever anything can be,
 * since it is the one that is told of the Escape key.
 */
function writeClick(screen: IGamemodeScreen, isOwned: boolean): TNullable<IGamemodeFunction> {
  const { clicks, hoverColor, indent, names, player } = screen;
  const own = clicks.filter(click => click.isOwned === isOwned);

  if (hoverColor === null || (isOwned && own.length === 0)) {
    return null;
  }

  const [callback, clicked, tag] = isOwned ? ["OnPlayerClickPlayerTextDraw", "playertextid", "PlayerText"] as const : ["OnPlayerClickTextDraw", "clickedid", "Text"] as const;
  const called = isOwned ? names.clickPlayer : names.click;

  return {
    name: called,
    parameters: `${player}, ${tag}:${clicked}`,
    comment: `// What a click does. Call it in ${callback}: if (${called}(${player}, ${clicked})) return 1;`,
    body: [
      ...writeBlock(`if (GetPVarInt(${player}, "${names.show}") != ${names.made})`, ["return 0;"], indent),
      ...isOwned
        ? []
        : ["", ...writeBlock(`if (${clicked} == Text:INVALID_TEXT_DRAW)`, [
            "// Another screen was hidden, which took the pointer away from this one too",
            ...writeBlock(`if (GetPVarInt(${player}, "${TAKEN}") != 0 && GetPVarInt(${player}, "${TAKEN}") - GetTickCount() > 0)`, [`SelectTextDraw(${player}, ${hoverColor});`, "return 1;"], indent),
            "",
            "// The Escape key. Another screen that shows is asked too, and has the pointer back",
            `${names.hide}(${player});`,
            "return 0;",
          ], indent)],
      ...own.flatMap(({ handle, title }) => ["", ...writeBlock(`if (${clicked} == ${handle})`, [`SendClientMessage(${player}, -1, "${title}");`, "return 1;"], indent)]),
      "",
      "return 0;",
    ],
  };
}

/**
 * @description
 * Write what makes a screen ready for a gamemode: a function that shows it to a player, one that hides it, and where it can be clicked those that are asked what was.
 * They call the functions the rest of the code is wrapped in, and need none of the callbacks of the server but the ones of a click.
 *
 * @param screen - What the screen is made of
 * @returns The functions, in the order they are written
 */
export function writeGamemode(screen: IGamemodeScreen): Array<IGamemodeFunction> {
  return [writeShow(screen), writeHide(screen), writeClick(screen, false), writeClick(screen, true)].filter(one => one !== null);
}
