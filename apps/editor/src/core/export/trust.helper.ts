import type { TNullable } from "@eoussama/core";
import type { IPawnHome } from "@satd/pawn";

import type { IExportSettings, IPawnSettings, IReadArgument, IReadTextDraw } from "../types/export.type.ts";
import type { IProject } from "../types/project.type.ts";

import { EPawnArgument, isSymbol, listActs, splitHandle, toLoneArgument, toLoneDeclaration, toLoneHandle } from "@satd/pawn";



/**
 * @description
 * Code that is trusted as it stands, which is what the project of this browser writes already
 */
interface ITrusted {

  /**
   * @description
   * The arguments
   */
  readonly computed: ReadonlySet<string>;

  /**
   * @description
   * What the TextDraws are kept in, each all of it as one text: a variable is trusted only along with its own declaration and its own player
   */
  readonly homes: ReadonlySet<string>;
}

/**
 * @description
 * Tell one thing a TextDraw is kept in from another, by the code of it alone
 *
 * @param home - What the TextDraw is kept in
 * @returns The code of it, as one text
 */
function toHomeKey(home: IPawnHome): string {
  const { declaration, handle, player, players, setter } = home;

  return JSON.stringify([handle, player, setter, players, declaration]);
}

/**
 * @description
 * List what is trusted of a file, since the project of this browser writes it. What that holds back is trusted only as long as the file says to hold it back too,
 * and what it declares is not left undeclared for the file.
 *
 * @param own - How the project of this browser is exported, or null where there is none
 * @param pawn - How the file says its code is written
 * @returns What is trusted
 */
function listTrusted(own: TNullable<IExportSettings>, pawn: IPawnSettings): ITrusted {
  const read = Object.values(own?.read ?? {});
  const [hasComputed, hasHomes] = [own?.pawn.keepsArguments === true || !pawn.keepsArguments, own?.pawn.declarations === false || pawn.declarations];

  return {
    computed: new Set(hasComputed ? read.flatMap(textdraw => Object.values(textdraw.arguments)).map(({ source }) => source) : []),
    homes: new Set(hasHomes ? read.flatMap(({ home }) => home === undefined ? [] : [toHomeKey(home)]) : []),
  };
}

/**
 * @description
 * Take what a file says a TextDraw is kept in for that only where it is a variable, for players that are one too. One that only a function finds, which is rare, is none:
 * the TextDraw is given a variable of its own then. A declaration that is none of that variable is left out, and is written anew, which takes that its indexes are players and numbers.
 * So the code has a declaration of whatever it gives a TextDraw to, and does not compile where the script has the variable for something else.
 *
 * @param home - What the file says
 * @returns What it is kept in, or nothing where that cannot be taken
 */
function takeHome(home: IPawnHome): IPawnHome | undefined {
  const toPlayer = (source: TNullable<string>): TNullable<string> | undefined => source === null ? null : listActs(source).length === 0 ? toLoneArgument(source) ?? undefined : undefined;
  const handle = toLoneHandle(home.handle);
  const parts = handle === null ? null : splitHandle(handle);
  const [player, setter] = [toPlayer(home.player), toPlayer(home.setter)];

  if (handle === null || parts === null || player === undefined || setter === undefined) {
    return undefined;
  }

  const declaration = home.declaration === null ? null : toLoneDeclaration(home.declaration, parts.variable);

  return declaration === null && parts.indexes.some(({ text }, at) => !home.players.includes(at) && !/^\d+$/.test(text))
    ? undefined
    : { ...home, handle, player, setter, declaration };
}

/**
 * @description
 * Take what a file says it remembers of the script of a TextDraw only where it can be nothing else
 *
 * @param textdraw - What the file says
 * @param trusted - What is trusted as it stands
 * @returns What is taken of it
 */
function takeTextDraw(textdraw: IReadTextDraw, trusted: ITrusted): IReadTextDraw {
  const { arguments: computed, colors, home, setters } = textdraw;
  const taken = Object.values(EPawnArgument).flatMap((argument): Array<readonly [string, IReadArgument]> => {
    const read = computed[argument];
    const source = read === undefined ? null : trusted.computed.has(read.source) ? read.source : toLoneArgument(read.source, argument === EPawnArgument.TEXT);

    return read === undefined || source === null ? [] : [[argument, { ...read, source }]];
  });
  const named = Object.entries(colors ?? {}).filter(([name]) => isSymbol(name));
  const kept = home === undefined || trusted.homes.has(toHomeKey(home)) ? home : takeHome(home);

  return {
    setters,
    arguments: Object.fromEntries(taken),
    ...kept === undefined ? {} : { home: kept },
    ...named.length === 0 ? {} : { colors: Object.fromEntries(named) },
  };
}

/**
 * @description
 * Take a project from a file that can have come from anybody. What it says a script had is written into code again, which runs on the server of whoever compiles that:
 * so it is read anew and held to what such a thing is made of, and what the project of this browser writes already is trusted.
 *
 * - What was computed can call a function or change a variable all the same. An export writes the plain values of a project that has any of that,
 *   until the user says otherwise by the setting there is for it.
 * - What a TextDraw is kept in is declared, whatever the file says of that. A variable the script of somebody else has is given no TextDraw without a word.
 *
 * @param project - The project, as the file has it
 * @param known - The project as this browser has it, or null where it has none
 * @returns The project, which is the very one where it says nothing of a script, and the names of what its values call or change, where an export does not write them for now
 */
export function takeForeign(project: IProject, known: TNullable<IProject> = null): readonly [project: IProject, acts: ReadonlyArray<string>] {
  const { editor } = project;

  if (editor.export === null || Object.keys(editor.export.read).length === 0) {
    return [project, []];
  }

  const { pawn } = editor.export;
  const trusted = listTrusted(known?.editor.export ?? null, pawn);
  const read = Object.fromEntries(Object.entries(editor.export.read).map(([id, textdraw]) => [id, takeTextDraw(textdraw, trusted)]));
  const all = Object.values(read);
  const acts = [...new Set(all.flatMap(textdraw => Object.values(textdraw.arguments)).map(({ source }) => source).filter(source => !trusted.computed.has(source)).flatMap(listActs))];
  const isDeclared = all.every(({ home }) => home === undefined || trusted.homes.has(toHomeKey(home)));

  return [{
    ...project,
    editor: { ...editor, export: { ...editor.export, pawn: { ...pawn, keepsArguments: pawn.keepsArguments && acts.length === 0, declarations: pawn.declarations || !isDeclared }, read } },
  }, acts];
}
