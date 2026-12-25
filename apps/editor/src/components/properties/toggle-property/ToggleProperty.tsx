import type { JSX } from "react";

import type { ITogglePropertyProps } from "../../../core/types/props/toggle-property.props.type.ts";

import { changeSelection, toSetEdit } from "../../../core/properties/edit.helper.ts";
import { getShared, isMixed } from "../../../core/properties/mixed.helper.ts";
import { Switch } from "../../ui/switch.tsx";



/**
 * @description
 * The switch of something the selected TextDraws have on or off. It is on when it is on for all of them.
 * When it is on for some and off for others it says Mixed beside it, and shows off: a click then turns it on for all.
 * Every click is one step.
 *
 * @param props - The toggle property props
 * @returns The rendered switch
 */
function ToggleProperty(props: ITogglePropertyProps): JSX.Element {
  const { textdraws, field } = props;
  const { title, action, read } = field;
  const value = getShared(textdraws, read);

  return (
    <>
      <Switch
        aria-label={title}
        checked={value === true}
        onCheckedChange={checked => changeSelection(action, toSetEdit(field, checked))}
      />

      {isMixed(value) && <span className="text-xs text-muted-foreground">Mixed</span>}
    </>
  );
}

export default ToggleProperty;
