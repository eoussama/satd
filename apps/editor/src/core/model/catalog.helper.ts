import { findCatalogModel } from "@satd/catalog";
import { isPreviewFont } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useModelStore } from "../../state/model.state.ts";



/**
 * @description
 * Hand the model store the catalog of the models people have a name for, which is a large part of the editor and is loaded apart from the rest.
 * What shows the name of a model hears of it from that store, and the canvas is drawn again when the document has a preview.
 */
export function shareCatalog(): void {
  useModelStore.getState().know(findCatalogModel);

  if (useDocumentStore.getState().history.present.state.textdraws.some(textdraw => isPreviewFont(textdraw.font))) {
    useGameStore.getState().bump();
  }
}
