import type { JSX, KeyboardEvent } from "react";

import type { ISearchDraftProps } from "../../../core/types/props/search-draft.props.type.ts";

import { Search } from "lucide-react";
import { useEffect, useEffectEvent } from "react";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field that stands where a picker is searched while the picker is on its way, so that nothing that is typed meanwhile is lost or runs a shortcut.
 * It looks as that one does, stands where it will, and has the focus. Escape clears what was typed before it closes anything,
 * and the arrow down and Enter are kept: they go to what is found and pick it once the picker is there. What is pressed after Enter is meant for nothing here.
 * Once the picker could not be loaded they are forgotten: whoever pressed them was told that it is not there. What was typed stays.
 *
 * @param props - The search draft props
 * @returns The rendered field
 */
function SearchDraft(props: ISearchDraftProps): JSX.Element {
  const { label, placeholder, ahead, isFailed = false, onChange } = props;
  const { text, rows, isEntered } = ahead;
  const forget = useEffectEvent(() => onChange({ text, rows: 0, isEntered: false }));
  const isForgotten = isFailed && (rows > 0 || isEntered);

  useEffect(() => {
    if (isForgotten) {
      forget();
    }
  }, [isForgotten]);

  /**
   * @description
   * Clear what was typed on Escape, and keep the arrows that go through what is found, and Enter
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "Escape" && text !== "") {
      event.preventDefault();
      event.stopPropagation();
      onChange({ text: "", rows: 0, isEntered: false });
    }
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();

      if (!isEntered) {
        onChange({ text, rows: Math.max(0, rows + (event.key === "ArrowDown" ? 1 : -1)), isEntered });
      }
    }
    else if (isFieldEnter(event) && (rows > 0 || text.trim() !== "")) {
      event.preventDefault();
      onChange({ text, rows, isEntered: true });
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
        onChange={event => onChange({ text: event.target.value, rows: 0, isEntered: false })}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

export default SearchDraft;
