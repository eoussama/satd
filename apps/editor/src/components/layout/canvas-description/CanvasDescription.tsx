import type { JSX } from "react";

import type { ICanvasDescriptionProps } from "../../../core/types/props/canvas-description.props.type.ts";

import { t } from "@satd/language";
import { formatCommandShortcut } from "../../../core/commands/keymap.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { describeCanvas } from "../../../core/stage/describe.helper.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useKeymap } from "../../../hooks/keymap.hook.ts";
import { useScreenLayout } from "../../../hooks/screen-layout.hook.ts";
import { useSelectedGuide } from "../../../hooks/selected-guide.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";



/**
 * @description
 * What is on the canvas, in words and out of sight: a screen reader has nothing else to go by there, and is told it as the canvas takes the focus.
 * While nothing is selected it says which key chooses something. It is told anew once a drag is over, and not in the middle of one.
 *
 * @param props - The canvas description props
 * @returns The rendered words
 */
function CanvasDescription(props: ICanvasDescriptionProps): JSX.Element {
  const { id } = props;
  const history = useSettledDocument(state => state.history);
  const selection = useSettledDocument(state => state.selection);
  const selectedGroups = useSettledDocument(state => state.selectedGroups);
  const guide = useSelectedGuide();
  const layout = useScreenLayout();
  const next = formatCommandShortcut(useKeymap(), ECommand.SELECT_NEXT, getPlatform());
  const isIdle = selection.length === 0 && guide === null && history.present.state.textdraws.length > 0;

  return (
    <p id={id} className="sr-only">
      {describeCanvas({ history, selectedGroups, selection }, guide, layout)}
      {isIdle && next !== null && ` ${t("layout.nextSelectsTheNextOne", { next })}`}
    </p>
  );
}

export default CanvasDescription;
