import { EditorView } from "@codemirror/view";
import { act, screen } from "@testing-library/react";
import { vi } from "vitest";



/**
 * @description
 * Wait for the parts of the editor that were asked for to be loaded and to show
 *
 * @returns A promise that settles once they do
 */
export async function loadParts(): Promise<void> {
  await act(async () => vi.dynamicImportSettled());
}

/**
 * @description
 * Find the editor of code a field is made with
 *
 * @param label - What the field is called
 * @returns The editor
 */
export function findCode(label: string): EditorView {
  const view = EditorView.findFromDOM(screen.getByRole("textbox", { name: label }));

  if (view === null) {
    throw new Error(`"${label}" is not a field of code.`);
  }

  return view;
}

/**
 * @description
 * Read the code a field holds
 *
 * @param label - What the field is called
 * @returns The code
 */
export function readCode(label: string): string {
  return findCode(label).state.doc.toString();
}

/**
 * @description
 * Type code in a field, in place of what it holds
 *
 * @param label - What the field is called
 * @param source - The code
 */
export function typeCode(label: string, source: string): void {
  const view = findCode(label);

  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: source }, userEvent: "input.type" });
}
