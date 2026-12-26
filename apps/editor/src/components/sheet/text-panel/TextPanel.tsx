import type { JSX } from "react";

import { createElement } from "react";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import LoadFailure from "../../generic/load-failure/LoadFailure.tsx";



/**
 * @description
 * Load the field of the text, with the editor of code it is made with
 *
 * @returns A promise that settles with the field
 */
const loadField = async (): Promise<typeof import("../sheet-field/SheetField.tsx")> => import("../sheet-field/SheetField.tsx");

/**
 * @description
 * The text of the document beside the canvas, in which both can be edited: what is typed is on the canvas at once,
 * and what is done on the canvas is written into the text.
 * The field is loaded once it shows first, with the editor of code it is made with.
 *
 * @returns The rendered field
 */
function TextPanel(): JSX.Element {
  const { component, failed, retry } = useLoadedComponent(loadField);

  return (
    <>
      {component !== null && createElement(component)}
      {component === null && failed && <LoadFailure what="The text" onRetry={retry} />}
    </>
  );
}

export default TextPanel;
