import type { JSX, KeyboardEvent } from "react";

import type { ISearchDraftProps } from "../../../core/types/props/search-draft.props.type.ts";

import { Search } from "lucide-react";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field that stands where a picker is searched while the picker is on its way, so that nothing that is typed meanwhile is lost or runs a shortcut.
 * It looks as that one does, stands where it will, and has the focus. Escape clears what was typed before it closes anything,
 * and Enter is kept: it picks what is found first once the picker is there.
 *
 * @param props - The search draft props
 * @returns The rendered field
 */
function SearchDraft(props: ISearchDraftProps): JSX.Element {
  const { label, placeholder, ahead, onChange } = props;
  const { text, isEntered } = ahead;

  /**
   * @description
   * Clear what was typed on Escape, and keep Enter
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape" && text !== "") {
      event.preventDefault();
      event.stopPropagation();
      onChange({ text: "", isEntered: false });
    }
    else if (isFieldEnter(event) && text.trim() !== "") {
      event.preventDefault();
      onChange({ text, isEntered: true });
    }
  };

  return (
    <div data-slot="search-draft" className="relative flex shrink-0 items-center border-b p-2">
      <Search aria-hidden className="pointer-events-none absolute left-4 size-3.5 text-muted-foreground" />

      <Input
        autoFocus
        data-first-focus
        type="search"
        aria-label={label}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        readOnly={isEntered}
        value={text}
        className="px-7 [&::-webkit-search-cancel-button]:hidden"
        onChange={event => onChange({ text: event.target.value, isEntered: false })}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

export default SearchDraft;
