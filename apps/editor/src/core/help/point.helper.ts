import type { TNullable } from "@eoussama/core";
import type { THelpTarget } from "../types/help.type.ts";

import { t } from "@satd/language";
import { useHelpStore } from "../../state/help.state.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Check if something is on the page for somebody to see
 *
 * @param element - The element
 * @returns True if it takes up room there, false otherwise
 */
function isShown(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();

  return width > 0 && height > 0;
}

/**
 * @description
 * Find the row of a field at the right by what it is called
 *
 * @param title - What it is called
 * @param heading - What it is under, or null where only one is called so
 * @returns The row, or null while there is none
 */
function findField(title: string, heading: TNullable<string>): TNullable<Element> {
  const panel = document.querySelector("[data-panel=side]");
  const section = heading === null ? panel : Array.from(panel?.querySelectorAll("h3") ?? []).find(one => one.textContent.trim() === heading && isShown(one))?.closest("section") ?? panel;
  const labels = section?.querySelectorAll("label, span, h3") ?? [];
  const label = Array.from(labels).find(one => one.childElementCount === 0 && one.textContent.trim() === title && isShown(one));

  return label?.closest("[data-slot=property-row]") ?? label ?? null;
}

/**
 * @description
 * Find what the help points at
 *
 * @param target - Where it is
 * @returns The first that shows of it, or null while none does
 */
export function findPointed(target: THelpTarget): TNullable<Element> {
  return "find" in target ? Array.from(document.querySelectorAll(target.find)).find(isShown) ?? null : findField(t(target.field), target.under === undefined ? null : t(target.under));
}

/**
 * @description
 * Show where something is, with a frame around it, and bring it into view first. What is not there yet is said not to be.
 *
 * @param target - Where it is
 */
export function pointAt(target: THelpTarget): void {
  const element = findPointed(target);

  if (element === null) {
    notify(t("help.itIsNotOnTheScreenYet"));
  }
  else {
    element.scrollIntoView({ block: "nearest", inline: "nearest" });
    useHelpStore.getState().point(target);
  }
}
