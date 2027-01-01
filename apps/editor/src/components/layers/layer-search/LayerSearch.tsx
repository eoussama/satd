import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { ILayerSearchProps } from "../../../core/types/props/layer-search.props.type.ts";

import { t } from "@satd/language";
import { Search, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The search over the list of layers: a field, and once something is typed in it how many TextDraws are found and a cross that shows them all again.
 *
 * - What is typed stays while TextDraws are selected and changed, and for as long as the project is there.
 * - An arrow down goes to the first one that is found, and leaves what is selected as it is. Enter selects it, and the keys are in the list from then on.
 * - Escape empties the field, and leaves it for the canvas once it is empty.
 * - The field takes the keys when it is asked for from elsewhere, with what it holds selected, for what is typed then to take its place.
 *
 * @param props - The layer search props
 * @returns The rendered search
 */
function LayerSearch(props: ILayerSearchProps): JSX.Element {
  const { search, found, onSearch, onEnter } = props;
  const sought = useLayersStore(state => state.sought);
  const ref = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (sought) {
      ref.current?.focus();
      ref.current?.select();
      useLayersStore.getState().answer();
    }
  }, [sought]);

  /**
   * @description
   * Go to the first one that is found on an arrow down, select it on Enter, and empty the field or leave it on Escape
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      onEnter(false);
    }
    else if (isFieldEnter(event)) {
      event.preventDefault();

      if (found !== null) {
        onEnter(true);
      }
    }
    else if (event.key === "Escape") {
      event.preventDefault();

      if (search === "") {
        leaveField(event.currentTarget);
      }
      else {
        onSearch("");
      }
    }
  };

  return (
    <div data-slot="layer-search" className="relative flex shrink-0 items-center border-b px-3 py-2">
      <Search aria-hidden className="pointer-events-none absolute left-5 size-3.5 text-muted-foreground" />

      <Input
        ref={ref}
        type="search"
        aria-label={t("layers.findALayer")}
        placeholder={t("layers.findALayer")}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        value={search}
        className="pr-15 pl-7 text-xs [&::-webkit-search-cancel-button]:hidden"
        onChange={(event: ChangeEvent<HTMLInputElement>) => onSearch(event.target.value)}
        onKeyDown={onKeyDown}
      />

      <p aria-live="polite" className="sr-only">{found === null ? "" : found === 0 ? t("layers.noLayerIsFound") : t("layers.countLayersAreFound", { count: found })}</p>

      {search !== "" && (
        <>
          <span aria-hidden="true" data-slot="layer-found" className="pointer-events-none absolute right-11 text-xs text-muted-foreground tabular-nums">{found}</span>

          <Tooltip>
            <TooltipTrigger
              render={(
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("layers.clearTheSearch")}
                  className="absolute right-3.5"
                  onClick={() => {
                    onSearch("");
                    ref.current?.focus();
                  }}
                />
              )}
            >
              <X className="size-3.5" />
            </TooltipTrigger>

            <TooltipContent align="end">{t("layers.clearTheSearch")}</TooltipContent>
          </Tooltip>
        </>
      )}
    </div>
  );
}

export default LayerSearch;
