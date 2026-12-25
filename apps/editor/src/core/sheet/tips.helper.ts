import type { Tooltip } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";

import { hoverTooltip } from "@codemirror/view";
import { faultsField, readingField } from "./field-state.helper.ts";
import { findTip } from "./hint.helper.ts";



/**
 * @description
 * Make a line with something in bold and something under it, as a tooltip shows it
 *
 * @param title - What is in bold
 * @param text - What is under it
 * @returns The element
 */
function createTip(title: string, text: string): HTMLElement {
  const [tip, head, body] = [document.createElement("div"), document.createElement("div"), document.createElement("div")];

  tip.className = "cm-tip";
  head.className = "cm-tip-title";
  head.textContent = title;
  body.textContent = text;
  tip.append(...title === "" ? [body] : [head, body]);

  return tip;
}

/**
 * @description
 * What is said of what the pointer rests on: what is wrong with it, or what it means
 */
export const TIPS = hoverTooltip((view, offset): TNullable<Tooltip> => {
  const reading = view.state.field(readingField);
  const faults = view.state.field(faultsField).faults.filter(({ start, end }) => start <= offset && offset <= end);
  const [fault] = faults;

  if (fault !== undefined) {
    return {
      pos: fault.start,
      end: fault.end,
      above: true,
      create: () => {
        const dom = document.createElement("div");

        dom.append(...faults.map(({ message }) => createTip("", message)));

        return { dom };
      },
    };
  }

  const tip = reading === null ? null : findTip(reading, offset);

  return tip === null ? null : { pos: tip.start, end: tip.end, above: true, create: () => ({ dom: createTip(tip.title, tip.text) }) };
}, { hoverTime: 400 });
