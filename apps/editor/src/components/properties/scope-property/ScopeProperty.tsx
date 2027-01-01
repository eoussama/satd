import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { t } from "@satd/language";
import { SCOPE_OPTIONS } from "../../../core/consts/options.const.ts";
import { SCOPE_ACTIONS } from "../../../core/consts/scope.const.ts";
import { setScope } from "../../../core/layers/reorder.helper.ts";
import { getShared } from "../../../core/properties/mixed.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";



/**
 * @description
 * Whom the selected TextDraws are made for: the two scopes side by side, of which the one they all have is pressed. Neither is when they differ.
 * A click on a scope gives it to all of them, as one step that says which, and a click on the one that is pressed changes nothing.
 *
 * @param props - The selected TextDraws
 * @returns The rendered buttons
 */
function ScopeProperty(props: ITextDrawsProps): JSX.Element {
  const scope = getShared(props.textdraws, textdraw => textdraw.scope);

  /**
   * @description
   * Give the selected TextDraws the scope that is clicked
   *
   * @param pressed - The scopes that are pressed after the click, which is none when the pressed one is clicked
   */
  const onChange = (pressed: Array<string>): void => {
    const option = SCOPE_OPTIONS.find(({ value }) => String(value) === pressed[0]);

    if (option !== undefined) {
      const { selection, change } = useDocumentStore.getState();

      change(SCOPE_ACTIONS[option.value], document => setScope(document, selection, option.value));
    }
  };

  return (
    <ToggleGroup aria-label={t("properties.scopeProperty.scope")} className="h-auto w-full flex-wrap" value={typeof scope === "number" ? [String(scope)] : []} onValueChange={onChange}>
      {SCOPE_OPTIONS.map(({ value, label }) => <ToggleGroupItem key={value} value={String(value)} className="h-5 min-w-max">{label}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}

export default ScopeProperty;
