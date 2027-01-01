import type { TAlignment } from "@satd/model";
import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { t } from "@satd/language";
import { EAlignment } from "@satd/model";
import { TextAlignCenter, TextAlignEnd, TextAlignStart } from "lucide-react";
import { ALIGNMENT_FIELD } from "../../../core/consts/fields.const.ts";
import { toSetEdit } from "../../../core/properties/edit.helper.ts";
import { changeField, getSharedField } from "../../../core/properties/readers.helper.ts";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The three sides text is aligned to, each with what it is called and its icon, in the order they are offered
 */
const ALIGNMENTS: ReadonlyArray<readonly [side: TAlignment, name: string, action: string, Icon: LucideIcon]> = [
  [EAlignment.LEFT, t("properties.alignmentProperty.left"), t("properties.alignLeft"), TextAlignStart],
  [EAlignment.CENTER, t("properties.alignmentProperty.center"), t("properties.alignCenter"), TextAlignCenter],
  [EAlignment.RIGHT, t("properties.alignmentProperty.right"), t("properties.alignRight"), TextAlignEnd],
];

/**
 * @description
 * The alignment of the selected TextDraws that are text: three buttons, of which the one of the side they are all aligned to is pressed.
 * None is pressed when they differ. A click on a side aligns them all to it, as one step,
 * and a click on the side that is pressed changes nothing: text is always aligned to a side.
 *
 * @param props - The alignment property props
 * @returns The rendered buttons
 */
function AlignmentProperty(props: ITextDrawsProps): JSX.Element {
  const alignment = getSharedField(props.textdraws, ALIGNMENT_FIELD);

  /**
   * @description
   * Align the selected TextDraws to the side that is clicked
   *
   * @param pressed - The sides that are pressed after the click, which is none when the pressed one is clicked
   */
  const onChange = (pressed: Array<string>): void => {
    const [value] = ALIGNMENTS.find(([side]) => String(side) === pressed[0]) ?? [];

    if (value !== undefined) {
      changeField(ALIGNMENT_FIELD, toSetEdit(ALIGNMENT_FIELD, value));
    }
  };

  return (
    <ToggleGroup aria-label={t("properties.alignmentProperty.alignment")} className="w-full" value={typeof alignment === "number" ? [String(alignment)] : []} onValueChange={onChange}>
      {ALIGNMENTS.map(([value, name, action, Icon]) => (
        <Tooltip key={value}>
          <TooltipTrigger render={<ToggleGroupItem value={String(value)} aria-label={name} />}>
            <Icon />
          </TooltipTrigger>

          <TooltipContent>{action}</TooltipContent>
        </Tooltip>
      ))}
    </ToggleGroup>
  );
}

export default AlignmentProperty;
