import type { IPieceChoiceSetting } from "@satd/model";
import type { JSX } from "react";

import type { IPiecePropertyProps } from "../../../core/types/props/piece-property.props.type.ts";

import { EPieceDirection, EPieceSetting } from "@satd/model";
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { changePieces, getChoiceTitle, getSharedValue } from "../../../core/piece/value.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What each direction is drawn as
 */
const ICONS = {
  [EPieceDirection.ACROSS]: ArrowRight,
  [EPieceDirection.DOWN]: ArrowDown,
  [EPieceDirection.UP]: ArrowUp,
} as const;

/**
 * @description
 * A setting of what is ready-made that has a few values, side by side: which way it goes, as arrows, or what stands in the middle of a ring, in words.
 * The one they all have is pressed, and none is where they differ. A click on one gives it to all of them, as one step, and on the one that is pressed it changes nothing.
 *
 * @param props - What is selected, and the setting
 * @returns The rendered choice
 */
function PieceChoice(props: IPiecePropertyProps<IPieceChoiceSetting>): JSX.Element {
  const { pieces, field } = props;
  const { setting, title } = field;
  const value = getSharedValue(pieces, setting.key);

  /**
   * @description
   * Give them the value that is clicked
   *
   * @param pressed - The value, or none when the one that is on was clicked
   */
  const onChange = (pressed: Array<string>): void => {
    const [picked] = pressed;

    if (picked !== undefined) {
      changePieces(field, () => picked);
    }
  };

  return (
    <ToggleGroup aria-label={title} className="h-auto w-full flex-wrap" value={isMixed(value) ? [] : [String(value)]} onValueChange={onChange}>
      {setting.choices.map((choice) => {
        const name = getChoiceTitle(choice);
        const Icon = setting.key === EPieceSetting.DIRECTION ? ICONS[choice as keyof typeof ICONS] : null;

        return Icon === null
          ? <ToggleGroupItem key={choice} value={String(choice)} className="h-5 min-w-max">{name}</ToggleGroupItem>
          : (
              <Tooltip key={choice}>
                <TooltipTrigger render={<ToggleGroupItem value={String(choice)} aria-label={name} className="h-5" />}>
                  <Icon />
                </TooltipTrigger>

                <TooltipContent>{name}</TooltipContent>
              </Tooltip>
            );
      })}
    </ToggleGroup>
  );
}

export default PieceChoice;
