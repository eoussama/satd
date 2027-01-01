import type { JSX, KeyboardEvent } from "react";

import type { ISearchDraftProps } from "../../../core/types/props/search-draft.props.type.ts";

import { Search } from "lucide-react";
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { holdKey, isGivingUp, isPicked, isPickerKey, leaveCaret, NOTHING_AHEAD } from "../../../core/ahead/ahead.helper.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field that stands where a picker is searched while the picker is on its way, so that nothing that is typed meanwhile is lost or runs a shortcut.
 * It looks as that one does, stands where it will, and has the focus. Escape clears what was typed before it closes anything.
 * The arrow down and Enter are held, for what is found once the picker is there, and so is the Tab key, since what it goes to is not there yet.
 * Whatever comes after one of them waits behind it, for what has the keys by then, as the canvas on which the next Enter puts what was picked.
 * A letter begins another search instead, for as long as nothing was picked, and a press of the pointer in the field gives the keys back to it in any case.
 * Once the picker could not be loaded all of them are forgotten: whoever pressed them was told that it is not there. What was typed stays.
 *
 * @param props - The search draft props
 * @returns The rendered field
 */
function SearchDraft(props: ISearchDraftProps): JSX.Element {
  const { label, placeholder, ahead, isFailed = false, onChange } = props;
  const { text, keys } = ahead;
  const ref = useRef<HTMLInputElement>(null);
  const forget = useEffectEvent(() => onChange({ text, keys: [] }));
  const isForgotten = isFailed && keys.length > 0;

  useEffect(() => {
    if (isForgotten) {
      forget();
    }
  }, [isForgotten]);

  useLayoutEffect(() => {
    const field = ref.current;

    return () => field === null ? undefined : leaveCaret(field);
  }, []);

  /**
   * @description
   * Clear what was typed on Escape, or leave what is held to be closed with the picker, and hold what is for that
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isGivingUp(event.key, keys)) {
      if (text !== "" && keys.length === 0) {
        event.preventDefault();
        event.stopPropagation();
      }

      onChange(NOTHING_AHEAD);

      return;
    }

    const isNext = event.key === "Tab" && !event.shiftKey;
    const held = isFailed ? null : holdKey(event, keys, isNext || isPickerKey(event, text, keys));

    if (held !== null) {
      event.preventDefault();
      event.stopPropagation();
      onChange({ text, keys: held });
    }
  };

  return (
    <div data-slot="search-draft" className="relative flex shrink-0 items-center border-b p-2">
      <Search aria-hidden className="pointer-events-none absolute start-4 size-3.5 text-muted-foreground" />

      <Input
        ref={ref}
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
        onPointerDown={() => keys.length > 0 && onChange({ text, keys: [] })}
        onChange={event => onChange({ text: event.target.value, keys: [] })}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

export default SearchDraft;
