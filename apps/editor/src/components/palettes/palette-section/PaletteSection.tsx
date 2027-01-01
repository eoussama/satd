import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";
import type { JSX } from "react";

import type { TGoalMaker } from "../../../core/types/sample.type.ts";

import { t } from "@satd/language";
import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { findEntryAfter, findPaletteAfter, toEntryId } from "../../../core/palette/entry.helper.ts";
import { removePalette } from "../../../core/palette/section.helper.ts";
import { getBesideOffset } from "../../../core/panel/beside.helper.ts";
import { takeColorTool } from "../../../core/sample/tool.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { useListedPalettes } from "../../../hooks/listed-palettes.hook.ts";
import { usePaletteListStore } from "../../../state/palette-list.state.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import { Popover, PopoverContent } from "../../ui/popover.tsx";
import PaletteColor from "../palette-color/PaletteColor.tsx";
import PaletteNew from "../palette-new/PaletteNew.tsx";
import PaletteRow from "../palette-row/PaletteRow.tsx";



/**
 * @description
 * The section of the properties with the palettes, while nothing is selected: those of the project first, then the others of the browser.
 * With none it is its heading and the way to make one, and nothing else.
 * That the browser does not keep them is said under the heading. A screen reader hears of it as it comes while the section shows, and not each time that shows again.
 *
 * A color opens the page it is changed on, beside the panel. What was pressed goes away with some of what is done here, and the keys are at what is in its place then.
 *
 * @returns The rendered section
 */
function PaletteSection(): JSX.Element {
  const listed = useListedPalettes();
  const isKept = usePaletteStore(state => state.isKept);
  const { opened, page, rename, renaming, show } = usePaletteListStore();
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const isTakingRef = useRef(false);
  const isThereRef = useRef(false);
  const nextRef = useRef<TNullable<string>>(null);
  // The row the page was opened from, or what is in the place of a color that was taken out there.
  const rowRef = useRef<TNullable<string>>(null);
  const palette = listed.find(({ palette: { id } }) => id === page?.palette)?.palette;
  const color = palette?.colors.find(({ id }) => id === page?.color);
  const asked = usePropertiesStore(({ asked, count }) => asked === EAsk.PALETTES ? count : 0);
  const trigger = page === null || color === undefined ? null : toEntryId(page.palette, color.id);

  /**
   * @description
   * Take a palette out, after which what is in its place in the list has the keys, or the way to make another one
   *
   * @param gone - The palette
   */
  const onDelete = (gone: IPalette): void => {
    nextRef.current = findPaletteAfter(listed.map(other => other.palette), gone.id) ?? "";
    show(null);
    removePalette(gone);
  };

  /**
   * @description
   * Take a color from the canvas for the one whose page is open. The page closes, so that it covers nothing of the canvas, and the row it is of has the keys again after that.
   *
   * @param toGoal - Tells what the color is for
   */
  const onTake = (toGoal: TGoalMaker): void => {
    isTakingRef.current = true;
    show(null);
    takeColorTool(toGoal(document.getElementById(trigger ?? "")));
  };

  /**
   * @description
   * Tell what has the keys once the page is closed
   *
   * @returns The canvas while a color is taken from it, what is in the place of a color that is gone, or the row the page was opened from
   */
  const findKeys = (): HTMLElement | boolean => {
    const isTaking = isTakingRef.current;

    isTakingRef.current = false;

    return isTaking ? findCanvas() ?? false : document.getElementById(rowRef.current ?? "") ?? true;
  };

  // Whoever goes to the palettes from elsewhere has the keys at the first of them, or at the way to make one, unless a name is asked for already.
  useLayoutEffect(() => {
    const section = sectionRef.current;

    if (asked > 0 && section !== null) {
      section.scrollIntoView({ block: "nearest" });

      if (!section.contains(document.activeElement)) {
        (section.querySelector<HTMLElement>("[data-slot=palette-row] button") ?? section.querySelector<HTMLElement>("button"))?.focus();
      }

      usePropertiesStore.getState().answer();
    }
  }, [asked]);

  useLayoutEffect(() => {
    rowRef.current = trigger ?? rowRef.current;
  }, [trigger]);

  // What an undo or another window took away is not gone on with once it is back.
  const isPageGone = page !== null && color === undefined;
  const isNameGone = renaming !== null && listed.every(({ palette: { id } }) => id !== renaming.id);

  useEffect(() => {
    if (isPageGone) {
      show(null);
    }

    if (isNameGone) {
      rename(null);
    }
  }, [isNameGone, isPageGone, rename, show]);

  // Nor is what goes away with the section, as when something is selected: nothing is to open by itself once it shows again.
  // An effect that is only run again is there at once, and the section is not gone then.
  useEffect(() => {
    isThereRef.current = true;

    return () => {
      isThereRef.current = false;

      queueMicrotask(() => {
        if (!isThereRef.current) {
          show(null);
          rename(null);
        }
      });
    };
  }, [rename, show]);

  useLayoutEffect(() => {
    if (nextRef.current !== null) {
      (document.getElementById(nextRef.current) ?? sectionRef.current?.querySelector<HTMLElement>("button"))?.focus();
      nextRef.current = null;
    }
  });

  return (
    <section ref={sectionRef} aria-labelledby={headingId} data-slot="palette-section" className="flex flex-col border-b px-3 py-2.5 has-data-[slot=palette-row]:pb-1.5">
      <div className="flex h-5 items-center justify-between gap-1">
        <h3 id={headingId} className="text-xs font-semibold">{t("palettes.paletteSection.palettes")}</h3>
        <PaletteNew />
      </div>

      <p aria-live="polite" data-slot="palettes-unkept" className={cn("text-[0.6875rem] leading-4 text-pretty text-warning", !isKept && "mt-1")}>
        {!isKept && t("palettes.thisBrowserDoesNotKeepChangesTo")}
      </p>

      {listed.length > 0 && (
        <Popover
          open={trigger !== null}
          triggerId={trigger}
          onOpenChange={(isOpen, { trigger: opener }) => {
            const [id, entry] = [opener?.closest("[data-palette]")?.getAttribute("data-palette") ?? null, opener?.getAttribute("data-color") ?? null];

            show(isOpen && id !== null && entry !== null ? { palette: id, color: entry, fresh: null } : null);
          }}
        >
          <div className="-mx-3 mt-1 flex flex-col">
            {listed.map(other => (
              <PaletteRow
                key={other.palette.id}
                listed={other}
                isOpen={opened.has(other.palette.id)}
                isRenaming={renaming?.id === other.palette.id}
                shown={page?.palette === other.palette.id ? page.color : null}
                onDelete={onDelete}
              />
            ))}
          </div>

          <PopoverContent aria-label={color?.name ?? t("palettes.colorOfAPalette")} data-steps="" initialFocus={findFirstFocus} finalFocus={findKeys} side="inline-start" align="start" sideOffset={({ positioner, side }) => getBesideOffset(document.getElementById(trigger ?? ""), positioner.width, side)}>
            {palette !== undefined && color !== undefined && page !== null && (
              <PaletteColor
                key={trigger}
                palette={palette}
                color={color}
                fresh={page.fresh}
                onDelete={() => {
                  rowRef.current = findEntryAfter(palette, color.id);
                  show(null);
                }}
                onTake={onTake}
              />
            )}
          </PopoverContent>
        </Popover>
      )}
    </section>
  );
}

export default PaletteSection;
