import type { ITextDraw, TTextDrawInit } from "@satd/model";
import type { ComponentType, JSX } from "react";

import type { ITextDrawsProps } from "../core/types/props/textdraws.props.type.ts";

import { createTextDraw, EFont } from "@satd/model";
import { act, render } from "@testing-library/react";

import { TooltipProvider } from "../components/ui/tooltip.tsx";
import { addTextDraw } from "../core/document/document.helper.ts";
import { useSelectedTextDraws } from "../hooks/selected-textdraws.hook.ts";
import { useDocumentStore } from "../state/document.state.ts";



/**
 * @description
 * Put model previews in the document, select them all and render a component that shows something of what is selected,
 * as the properties panel does
 *
 * @param Shown - The component
 * @param inits - What each differs from a model preview with the game's defaults, its id being its name
 */
export function renderSelected(Shown: ComponentType<ITextDrawsProps>, ...inits: ReadonlyArray<Partial<TTextDrawInit> & { id: string }>): void {
  /**
   * @description
   * The component, with what is selected by now
   *
   * @returns The rendered component
   */
  function Selected(): JSX.Element {
    return <TooltipProvider><Shown textdraws={useSelectedTextDraws()} /></TooltipProvider>;
  }

  for (const init of inits) {
    act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ name: init.id, font: EFont.PREVIEW, textSize: { x: 64, y: 64 }, ...init }))));
  }

  act(() => useDocumentStore.getState().select(inits.map(init => init.id)));
  render(<Selected />);
}

/**
 * @description
 * Read the TextDraws of the document
 *
 * @returns The TextDraws, in the order of the document
 */
export function readTextDraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}
