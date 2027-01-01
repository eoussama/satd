import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { renameTextDraw } from "../textdraw/name.helper.ts";
import { carryCopies } from "./repeat.helper.ts";
import { carryTraces } from "./trace.helper.ts";



/**
 * @description
 * Give a TextDraw of the document being edited another name, as one step. When its id follows its name, whatever goes by the id
 * goes on with it: it stays selected, hidden and locked as it was, the list of layers stays on its row,
 * and a copy that was just made is still one that is duplicated again.
 * A name the TextDraw cannot take changes nothing.
 *
 * @param id - The id of the TextDraw
 * @param name - The new name, whose spaces around it do not count
 */
export function giveName(id: string, name: string): void {
  const { history, selection, change } = useDocumentStore.getState();
  const { anchor, active, track } = useLayersStore.getState();
  const [document, renamed] = renameTextDraw(history.present.state, id, name);
  const follow = <T>(value: T): T | string => value === id ? renamed : value;

  carryTraces(new Map([[id, renamed]]));
  change(t("document.rename.rename"), () => document, null, selection.map(follow));
  carryCopies(selection, follow);
  track(follow(anchor), follow(active));
}
