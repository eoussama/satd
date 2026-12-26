import type { TNullable } from "@eoussama/core";
import type { TAway } from "../enums/away.enum.ts";
import type { TSaveTone } from "../enums/save-tone.enum.ts";
import type { TTabMark } from "../enums/tab-mark.enum.ts";
import type { ITab } from "../types/tab.type.ts";

import { ESaveTone } from "../enums/save-tone.enum.ts";
import { ETabMark } from "../enums/tab-mark.enum.ts";
import { isFileBehind } from "../project/snapshot.helper.ts";
import { describeSaving } from "../project/status.helper.ts";



/**
 * @description
 * Make the id of the element of a tab, by which what shows the project says whose it is
 *
 * @param id - The id of the project
 * @returns The id of the element
 */
export function toTabId(id: string): string {
  return `tab-${id}`;
}

/**
 * @description
 * Tell what the tab of a project says of it beside its name: only what there is something to do about.
 * That everything is saved goes without saying, as does that it is being saved.
 *
 * @param away - Why the window does not have the project, or null while it does
 * @param tone - How the saving of the project is
 * @returns What it says, or null when there is nothing to say
 */
export function toTabMark(away: TNullable<TAway>, tone: TSaveTone): TNullable<TTabMark> {
  if (away !== null) {
    return ETabMark.AWAY;
  }

  return tone === ESaveTone.FAILED ? ETabMark.UNKEPT : tone === ESaveTone.BEHIND ? ETabMark.BEHIND : null;
}

/**
 * @description
 * Tell what the tab of a project that is not on says of it beside its name. One that was not read since the window opened says what it said then.
 *
 * @param tab - The tab
 * @returns What it says, or null when there is nothing to say
 */
export function readTabMark(tab: ITab): TNullable<TTabMark> {
  const { isAway, isBehind, work } = tab;

  if (work === null) {
    return isAway ? ETabMark.AWAY : isBehind ? ETabMark.BEHIND : null;
  }

  const { away, failure, file, status } = work.project;

  return toTabMark(away, describeSaving(status, failure, file?.name ?? null, isFileBehind(work)).tone);
}
