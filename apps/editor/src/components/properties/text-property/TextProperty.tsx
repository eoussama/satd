import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { ITextPropertyProps } from "../../../core/types/props/text-property.props.type.ts";

import { inOrder, t } from "@satd/language";
import { isSpriteFont, MAX_SPRITE_TEXT_LENGTH, MAX_TEXT_LENGTH } from "@satd/model";
import { useId, useLayoutEffect, useRef } from "react";
import { TEXT_FIELD } from "../../../core/consts/fields.const.ts";
import { LINE_BREAK } from "../../../core/consts/typing.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { toSetEdit } from "../../../core/properties/edit.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { changeField, getSharedField, listReaders } from "../../../core/properties/readers.helper.ts";
import { hasUnseenText } from "../../../core/textdraw/kind.helper.ts";
import { countSentBytes } from "../../../core/textdraw/sent.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { isInDots } from "../../../core/words/field.helper.ts";
import { useSelectedWords } from "../../../hooks/selected-words.hook.ts";
import { useSpriteShelves } from "../../../hooks/sprite-shelves.hook.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import SpritePicker from "../../sprites/sprite-picker/SpritePicker.tsx";
import { Textarea } from "../../ui/textarea.tsx";
import ColorDots from "../../words/color-dots/ColorDots.tsx";



/**
 * @description
 * How many times the field was entered, by all the fields there ever were. Each time is told apart from every other,
 * so that what is typed in one stay in the field is one step, and never part of the step of an earlier stay.
 */
let stays = 0;

/**
 * @description
 * The field of what the selected texts say, or of the texture the selected sprites name: several lines tall, and written as a script passes the text,
 * so that tokens such as ~r~ stay visible. What is typed applies at once, to every selected TextDraw,
 * and everything typed in one stay in the field is one step.
 *
 * The game has no line break but its own token, so Enter types ~n~, and a line break that is pasted becomes one.
 * The text of a sprite has no lines: it names a texture. Enter selects it whole there, as in any field of one line,
 * and a line break that is pasted along with a name is left out.
 * Under the field stands how many bytes the server is given of the text, of how many the game takes: 799, or 63 for the text of a sprite,
 * which names a texture. The count is shown as an error once it is over.
 * Texts that differ show as Mixed, and typing then gives one text to all.
 * A box is drawn with letters that have no width, as scripts write one. What is typed into it would not show, and nothing would say why, so that is said under it.
 *
 * The field takes the caret when it is asked for from elsewhere, as Enter does on a text that cannot be typed on the canvas, and a double click on a sprite
 * while there are no textures to pick from. The whole text is selected then, as in the other fields, for what is typed to take its place:
 * most texts are a copy of another that is to say something else. An arrow key goes to an end of what was there.
 * Escape leaves the field, and the keys are the canvas's again.
 *
 * The text of a sprite names a texture of the game, and stands in one line, or in as many as it is long. Once files of the user's game are known,
 * sprites are offered the textures to pick from beside it, and picking one is one step. Typing the name still works, and until then
 * a hint says how one is written.
 *
 * @param props - The text property props
 * @returns The rendered field and its count
 */
function TextProperty(props: ITextPropertyProps): JSX.Element {
  const { textdraws, field: edited = TEXT_FIELD } = props;
  const text = getSharedField(textdraws, edited);
  const sprites = listReaders(edited, textdraws).every(textdraw => isSpriteFont(textdraw.font));
  const pickable = useSpriteShelves().length > 0 && sprites;
  const limit = sprites ? MAX_SPRITE_TEXT_LENGTH : MAX_TEXT_LENGTH;
  const length = isMixed(text) ? null : countSentBytes(text);
  const isUnseen = textdraws.length === 1 && textdraws.every(hasUnseenText);
  const unseenId = useId();
  const stayRef = useRef("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const noteId = useId();
  const unseenRef = useRef<HTMLParagraphElement>(null);
  const asked = usePropertiesStore(state => state.asked === EAsk.TEXT || (state.asked === EAsk.SPRITE && !pickable));

  // Words get a color by the codes around them, which are the same for several texts only where those say the same in the same color.
  const isColored = !sprites && !isMixed(text) && !isMixed(getSharedField(textdraws, { ...edited, read: ({ color }) => color }));
  const words = useSelectedWords(ref, isColored ? listReaders(edited, textdraws)[0] ?? null : null);

  // Beside the dots a count of four digits has no room for what the game takes, which it is over anyway.
  const isTight = words.colors !== null;

  // The field shows the text of what is selected by now, so the caret lands in the text it was asked for.
  // Safari leaves the panel scrolled as it is where the text is selected as the field takes the focus: what is typed would go to a field out of sight.
  useLayoutEffect(() => {
    const field = ref.current;

    if (asked && field !== null) {
      field.focus();
      field.select();
      field.scrollIntoView({ block: "nearest" });
      usePropertiesStore.getState().answer();
    }
  }, [asked]);

  // Of a box the field stands low in the panel. What is said of what is typed there would be out of sight.
  useLayoutEffect(() => {
    if (isUnseen && document.activeElement === ref.current) {
      unseenRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isUnseen]);

  /**
   * @description
   * Give the selected TextDraws a text, as part of the step of this stay in the field
   *
   * @param typed - The text as the field holds it
   */
  const apply = (typed: string): void => {
    changeField(edited, toSetEdit(edited, typed.replace(/\r?\n/g, sprites ? "" : LINE_BREAK)), stayRef.current);
  };

  /**
   * @description
   * Type the token of a line break on Enter, where the caret is, in place of what is selected, or select the whole name of a texture,
   * and leave the field on Escape
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    const field = event.currentTarget;

    // A press that only composes a character is the composition's.
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      leaveField(field);
    }

    if (!isFieldEnter(event)) {
      return;
    }

    event.preventDefault();

    if (sprites) {
      field.select();

      return;
    }

    field.setRangeText(LINE_BREAK, field.selectionStart, field.selectionEnd, "end");
    apply(field.value);
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex gap-1.5">
        <Textarea
          ref={ref}
          dir="ltr"
          aria-label={edited.title}
          aria-describedby={isUnseen ? unseenId : undefined}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          rows={sprites ? 1 : 3}
          value={isMixed(text) ? "" : text}
          placeholder={isMixed(text) ? t("properties.textProperty.mixed") : undefined}
          className={cn("max-h-40 font-mono leading-4 break-all", sprites && "min-h-6 py-0.75")}
          onFocus={({ relatedTarget }) => {
            // The dots are of this stay, and what they do is part of its step.
            stayRef.current = isInDots(relatedTarget) ? stayRef.current : `text-${++stays}`;
          }}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => apply(event.target.value)}
          onKeyDown={onKeyDown}
        />

        {pickable && <SpritePicker text={text} onPick={picked => changeField(edited, toSetEdit(edited, picked))} />}
      </div>

      <div ref={words.rowRef} className="relative flex flex-wrap items-center justify-between gap-x-2 text-[0.6875rem] leading-4 text-muted-foreground">
        {words.colors !== null && <ColorDots className="-ms-1.25 -me-4 -my-1" colors={words.colors} describedBy={words.note === null ? undefined : noteId} onPick={words.pick} onLeave={words.leave} onTravel={words.travel} />}
        {!pickable && words.colors === null && <span>{sprites ? t("properties.textProperty.asLdSpacWhite") : t("properties.enterTypesNANewLine")}</span>}

        <span data-slot="text-length" className={cn("pointer-events-none ms-auto shrink-0 tabular-nums", length !== null && length > limit && "text-destructive")}>
          <span aria-hidden="true">{length === null ? t("properties.textProperty.mixed") : isTight && length > 999 ? length : inOrder(`${length} / ${limit}`)}</span>
          <span className="sr-only">{length === null ? t(sprites ? "properties.theTexturesDiffer" : "properties.theTextsDiffer") : t("properties.textProperty.lengthOfLimitBytes", { length, limit })}</span>
        </span>

        {words.note !== null && words.colors !== null && <p id={noteId} data-slot="words-note" className="pointer-events-none absolute inset-x-0 top-full z-10 mt-1.5 rounded-xl border border-edge bg-popover px-2 py-1.5 text-pretty text-popover-foreground shadow-md">{words.note}</p>}
      </div>

      {isUnseen && <p ref={unseenRef} id={unseenId} data-slot="unseen" className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">{t("properties.noneOfItShowsItsLettersAre")}</p>}
    </div>
  );
}

export default TextProperty;
