import type { TNullable } from "@eoussama/core";
import type { IPawnHome } from "@satd/pawn";

import type { IReadTextDraw } from "../types/export.type.ts";
import type { IProject } from "../types/project.type.ts";

import { isDefined } from "@eoussama/core";
import { listActs } from "@satd/pawn";



/**
 * @description
 * List what of a script a TextDraw computes that does something besides being a value
 *
 * @param textdraw - What is remembered of the TextDraw
 * @returns Each such argument, as the script had it
 */
function listComputed(textdraw: IReadTextDraw): ReadonlyArray<string> {
  return Object.values(textdraw.arguments).map(({ source }) => source).filter(source => listActs(source).length > 0);
}

/**
 * @description
 * List what of a script says where a TextDraw is kept and does something besides
 *
 * @param home - What the TextDraw is kept in, or nothing where that is not known
 * @returns Each such piece, as the script had it
 */
function listKeeping(home: IPawnHome | undefined): ReadonlyArray<string> {
  return [home?.handle, home?.player, home?.setter, home?.declaration].filter(isDefined).filter(source => listActs(source).length > 0);
}

/**
 * @description
 * Hold back what a project from a file has of its script that calls functions or changes variables. The file can have come from anybody,
 * and what it says a script had runs on the server of whoever compiles the code. What the project of this browser writes already is trusted.
 *
 * - An export writes the plain values of what was computed until the user says otherwise, by the setting there is for that. Nothing of it is lost.
 * - A TextDraw that is kept in something only a function finds, which is rare, is given a variable of its own.
 *
 * @param project - The project, as the file has it
 * @param known - The project as this browser has it, or null where it has none
 * @returns The project, which is the very one where there is nothing to hold back, and the names of what the values that are held back call or change
 */
export function holdActs(project: IProject, known: TNullable<IProject> = null): readonly [project: IProject, acts: ReadonlyArray<string>] {
  const { editor } = project;
  const own = known?.editor.export ?? null;

  if (editor.export === null) {
    return [project, []];
  }

  const { pawn, read } = editor.export;
  const trusted = new Set(Object.values(own?.read ?? {}).flatMap(textdraw => [...own?.pawn.keepsArguments === true ? listComputed(textdraw) : [], ...listKeeping(textdraw.home)]));
  const isHeld = (source: string): boolean => !trusted.has(source);
  const computed = Object.values(read).flatMap(listComputed).filter(isHeld);
  const strange = Object.entries(read).filter(([, { home }]) => listKeeping(home).some(isHeld));

  if (computed.length === 0 && strange.length === 0) {
    return [project, []];
  }

  const homeless = strange.map(([id, { arguments: kept, colors, setters }]) => [id, { arguments: kept, setters, ...colors === undefined ? {} : { colors } }] as const);

  return [
    { ...project, editor: { ...editor, export: { ...editor.export, pawn: { ...pawn, keepsArguments: pawn.keepsArguments && computed.length === 0 }, read: { ...read, ...Object.fromEntries(homeless) } } } },
    [...new Set(computed.flatMap(listActs))],
  ];
}
