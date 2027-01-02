import type { TNullable } from "@eoussama/core";
import type { IPawnHome } from "@satd/pawn";

import type { IExportSettings, IReadArgument, IReadTextDraw } from "../types/export.type.ts";
import type { IProject } from "../types/project.type.ts";

import { EPawnArgument, isSymbol, listActs, splitHandle, toLoneArgument, toLoneDeclaration, toLoneHandle } from "@satd/pawn";



/**
 * @description
 * What a file says a script had, as far as it is taken
 */
type TRead = IExportSettings["read"];

/**
 * @description
 * Tell how the code of a project calls what it keeps its TextDraws in, which is all that goes into that
 *
 * @param project - The project
 * @param read - What is remembered of its script
 * @returns All of it as one text, which is the same for two projects whose code has the same variables
 */
function toVariablesKey(project: IProject, read: TRead): string {
  const { document, editor } = project;
  const { globalArray, playerArray, variables } = editor.export?.pawn ?? {};
  const textdraws = document.textdraws.map(({ group, id, name, part, scope }) => [group, id, name, part, scope]);
  const homes = Object.entries(read).map(([id, { home }]) => [id, home]);

  return JSON.stringify([globalArray, playerArray, variables, document.groups, textdraws, homes]);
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

  return declaration === null && parts.indexes.some(({ text }, at) => !home.players.includes(at) && !/^\d{1,5}$/.test(text))
    ? undefined
    : { ...home, handle, player, setter, declaration };
}

/**
 * @description
 * Leave out what cannot be declared together: where nothing says how a variable is declared, all that is kept in it has to have its players and numbers at the same places
 *
 * @param read - What is taken of a file
 * @returns The same without a variable for each TextDraw that has them elsewhere than the first one in its variable
 */
function takeAlike(read: TRead): TRead {
  const shapes = new Map<string, string>();

  return Object.fromEntries(Object.entries(read).map(([id, { home, ...rest }]) => {
    const parts = home === undefined || home.declaration !== null ? null : splitHandle(home.handle);

    if (home === undefined || parts === null) {
      return [id, home === undefined ? rest : { ...rest, home }];
    }

    const shape = parts.indexes.map((_, at) => home.players.includes(at)).join();
    const isAlike = (shapes.get(parts.variable) ?? shape) === shape;

    shapes.set(parts.variable, shapes.get(parts.variable) ?? shape);

    return [id, isAlike ? { ...rest, home } : rest];
  }));
}

/**
 * @description
 * Take what a file says it remembers of the script of a TextDraw only where it can be nothing else
 *
 * @param textdraw - What the file says
 * @param trusted - The arguments that are trusted as they stand
 * @returns What is taken of it
 */
function takeTextDraw(textdraw: IReadTextDraw, trusted: ReadonlySet<string>): IReadTextDraw {
  const { arguments: computed, colors, home, setters } = textdraw;
  const taken = Object.values(EPawnArgument).flatMap((argument): Array<readonly [string, IReadArgument]> => {
    const read = computed[argument];
    const source = read === undefined ? null : trusted.has(read.source) ? read.source : toLoneArgument(read.source, argument === EPawnArgument.TEXT);

    return read === undefined || source === null ? [] : [[argument, { ...read, source }]];
  });
  const named = Object.entries(colors ?? {}).filter(([name]) => isSymbol(name));
  const kept = home === undefined ? undefined : takeHome(home);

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
 * - What a TextDraw is kept in is declared, whatever the file says of that, unless the project of this browser has the very same variables and does not declare them.
 *   A variable the script of somebody has for something else is given no TextDraw without a word: the code does not compile then.
 *
 * @param project - The project, as the file has it
 * @param known - The project as this browser has it, or null where it has none
 * @returns The project, and the names of what its values call or change, where an export does not write them for now
 */
export function takeForeign(project: IProject, known: TNullable<IProject> = null): readonly [project: IProject, acts: ReadonlyArray<string>] {
  const { editor } = project;

  if (editor.export === null) {
    return [project, []];
  }

  const { pawn, read: given } = editor.export;
  const own = known?.editor.export ?? null;
  const ownKey = known === null || own === null ? null : toVariablesKey(known, own.read);
  const isSame = toVariablesKey(project, given) === ownKey;
  // What is held back here is trusted only as long as the file says to hold it back too.
  const trusted = new Set(own?.pawn.keepsArguments === true || !pawn.keepsArguments ? Object.values(own?.read ?? {}).flatMap(textdraw => Object.values(textdraw.arguments)).map(({ source }) => source) : []);
  const taken = Object.entries(given).map(([id, textdraw]): [string, IReadTextDraw] => {
    const all = takeTextDraw(textdraw, trusted);

    return [id, isSame && textdraw.home !== undefined ? { ...all, home: textdraw.home } : all];
  });
  const read = isSame ? Object.fromEntries(taken) : takeAlike(Object.fromEntries(taken));
  const acts = [...new Set(Object.values(read).flatMap(textdraw => Object.values(textdraw.arguments)).map(({ source }) => source).filter(source => !trusted.has(source)).flatMap(listActs))];
  const isUndeclared = !pawn.declarations && own?.pawn.declarations === false && toVariablesKey(project, read) === ownKey;

  return [{ ...project, editor: { ...editor, export: { ...editor.export, pawn: { ...pawn, keepsArguments: pawn.keepsArguments && acts.length === 0, declarations: !isUndeclared }, read } } }, acts];
}
