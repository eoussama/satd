import type { JSX } from "react";

import type { IPropertyPartProps } from "../../../core/types/props/property-part.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";



/**
 * @description
 * The field of one of two properties that share a row, where the game can ignore the one and read the other.
 * It is left out or dimmed by itself, the way a row is, and the row says why. Its place stays empty when it is left out:
 * the other field is as wide with it as without, also while that one is what makes the game ignore this one.
 *
 * @param props - The property part props
 * @returns The rendered field, or its empty place
 */
function PropertyPart(props: IPropertyPartProps): JSX.Element {
  const { ignored, children } = props;
  const shown = useSettingsStore(state => ignored === null || state.settings.editor.showIgnored);

  return (
    <div data-slot="property-part" data-ignored={ignored === null ? undefined : ""} className={cn("flex min-w-0 flex-1", ignored !== null && "opacity-50 focus-within:opacity-100 hover:opacity-100 contrast-more:opacity-100")}>
      {shown && children}
    </div>
  );
}

export default PropertyPart;
