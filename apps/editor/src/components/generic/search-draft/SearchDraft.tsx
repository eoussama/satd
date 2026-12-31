import type { JSX, KeyboardEvent } from "react";

import type { ISearchDraftProps } from "../../../core/types/props/search-draft.props.type.ts";

import { Search } from "lucide-react";
import { useEffect, useEffectEvent } from "react";
import { holdKey, isPicked, isPickerKey, NOTHING_AHEAD } from "../../../core/ahead/ahead.helper.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field that stands where a picker is searched while the picker is on its way, so that nothing that is typed meanwhile is lost or runs a shortcut.
 * It looks as that one does, stands where it will, and has the focus. Escape clears what was typed before it closes anything.
 * The arrow down and the keys that go on from there, and Enter, are held: they go to what is found and pick it once the picker is there.
 * What is pressed after Enter is held as well, for what has the keys once something was picked, as the canvas on which the next Enter puts it.
 * Once the picker could not be loaded all of them are forgotten: whoever pressed them was told that it is not there. What was typed stays.
 *
 * @param props - The search draft props
 * @returns The rendered field
 */
function SearchDraft(props: ISearchDraftProps): JSX.Element {
  const { label, placeholder, ahead, isFailed = false, onChange } = props;
  const { text, keys } = ahead;
  const forget = useEffectEvent(() => onChange({ text, keys: [] }));
  const isForgotten = isFailed && keys.length > 0;

  useEffect(() => {
    if (isForgotten) {
      forget();
    }
  }, [isForgotten]);

  /**
   * @description
   * Clear what was typed on Escape, and hold what is for the picker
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
      onChange(NOTHING_AHEAD);

      return;
    }

    const held = holdKey(event, keys, isPickerKey(event.key, text, keys));

    if (held !== null) {
      event.preventDefault();
      onChange({ text, keys: held });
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
        readOnly={isPicked(keys)}
        value={text}
        className="px-7 [&::-webkit-search-cancel-button]:hidden"
        onChange={event => onChange({ text: event.target.value, keys: [] })}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

export default SearchDraft;
