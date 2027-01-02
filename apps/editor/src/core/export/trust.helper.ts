import type { TNullable } from "@eoussama/core";
import type { IPawnHome } from "@satd/pawn";

import type { IExportSettings, IReadArgument, IReadTextDraw } from "../types/export.type.ts";
import type { IProject } from "../types/project.type.ts";

import { EPawnArgument, isSymbol, listActs, toLoneArgument, toLoneDeclaration, toLoneHandle } from "@satd/pawn";



/**
 * @description
 * Tells whether code is trusted as it stands, as what the project of this browser writes already is
 */
type TIsTrusted = (source: string) => boolean;

/**
 * @description
 * List all code a project remembers of its script
 *
 * @param settings - How the project is exported, or null where it says nothing of it
 * @returns Each piece, as the script had it
 */
function listCode(settings: TNullable<IExportSettings>): ReadonlyArray<string> {
  return Object.values(settings?.read ?? {}).flatMap(({ arguments: computed, home }) => [
    ...Object.values(computed).map(({ source }) => source),
    ...[home?.handle, home?.player, home?.setter, home?.declaration].filter(source => typeof source === "string"),
  ]);
}

/**
 * @description
 * Take what a file says a TextDraw is kept in for that only where it is a variable, for players that are one too. One that only a function finds, which is rare, is none:
 * the TextDraw is given a variable of its own then. A declaration that is none is left out, and is written anew.
 *
 * @param home - What the file says
 * @param isTrusted - Tells what is trusted as it stands
 * @returns What it is kept in, or nothing where that cannot be taken
 */
function takeHome(home: IPawnHome, isTrusted: TIsTrusted): IPawnHome | undefined {
  const take = (source: string, toPlain: (source: string) => TNullable<string>): TNullable<string> => isTrusted(source) ? source : toPlain(source);
  const toPlayer = (source: string): TNullable<string> => listActs(source).length === 0 ? toLoneArgument(source) : null;
  const handle = take(home.handle, toLoneHandle);
  const [player, setter] = [home.player, home.setter].map(source => source === null ? null : take(source, toPlayer) ?? undefined);

  return handle === null || player === undefined || setter === undefined
    ? undefined
    : { ...home, handle, player, setter, declaration: home.declaration === null ? null : take(home.declaration, toLoneDeclaration) };
}

/**
 * @description
 * Take what a file says it remembers of the script of a TextDraw only where it can be nothing else
 *
 * @param textdraw - What the file says
 * @param isTrusted - Tells what is trusted as it stands
 * @returns What is taken of it
 */
function takeTextDraw(textdraw: IReadTextDraw, isTrusted: TIsTrusted): IReadTextDraw {
  const { arguments: computed, colors, home, setters } = textdraw;
  const taken = Object.values(EPawnArgument).flatMap((argument): Array<readonly [string, IReadArgument]> => {
    const read = computed[argument];
    const source = read === undefined ? null : isTrusted(read.source) ? read.source : toLoneArgument(read.source, argument === EPawnArgument.TEXT);

    return read === undefined || source === null ? [] : [[argument, { ...read, source }]];
  });
  const named = Object.entries(colors ?? {}).filter(([name]) => isSymbol(name));
  const kept = home === undefined ? undefined : takeHome(home, isTrusted);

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
 * What was computed can call a function or change a variable all the same. An export writes the plain values of a project that has any of that,
 * until the user says otherwise by the setting there is for it.
 *
 * @param project - The project, as the file has it
 * @param known - The project as this browser has it, or null where it has none
 * @returns The project, which is the very one where it says nothing of a script, and the names of what its values call or change, where an export does not write them for now
 */
export function takeForeign(project: IProject, known: TNullable<IProject> = null): readonly [project: IProject, acts: ReadonlyArray<string>] {
  const { editor } = project;
  const own = known?.editor.export ?? null;

  if (editor.export === null || Object.keys(editor.export.read).length === 0) {
    return [project, []];
  }

  const { pawn } = editor.export;
  // What is not written here is trusted only as long as it is not written for the file either.
  const trusted = new Set(own?.pawn.keepsArguments === true || !pawn.keepsArguments ? listCode(own) : []);
  const isTrusted = (source: string): boolean => trusted.has(source);
  const read = Object.fromEntries(Object.entries(editor.export.read).map(([id, textdraw]) => [id, takeTextDraw(textdraw, isTrusted)]));
  const acts = [...new Set(Object.values(read).flatMap(textdraw => Object.values(textdraw.arguments)).map(({ source }) => source).filter(source => !isTrusted(source)).flatMap(listActs))];

  return [{ ...project, editor: { ...editor, export: { ...editor.export, pawn: { ...pawn, keepsArguments: pawn.keepsArguments && acts.length === 0 }, read } } }, acts];
}
