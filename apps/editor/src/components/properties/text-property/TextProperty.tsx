import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { isSpriteFont, MAX_SPRITE_TEXT_LENGTH, MAX_TEXT_LENGTH } from "@satd/model";
import { useRef } from "react";
import { TEXT_FIELD } from "../../../core/consts/fields.const.ts";
import { changeSelection, toSetEdit } from "../../../core/properties/edit.helper.ts";
import { getShared, isMixed } from "../../../core/properties/mixed.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useGameStore } from "../../../state/game.state.ts";
import SpritePicker from "../../sprites/sprite-picker/SpritePicker.tsx";
import { Textarea } from "../../ui/textarea.tsx";



/**
 * @description
 * The token at which the game always breaks a line of text
 */
const LINE_BREAK = "~n~";

/**
 * @description
 * How many times the field was entered, by all the fields there ever were. Each time is told apart from every other,
 * so that what is typed in one stay in the field is one step, and never part of the step of an earlier stay.
 */
let stays = 0;

/**
 * @description
 * The field of the text of the selected TextDraws: several lines tall, and written as a script passes the text,
 * so that tokens such as ~r~ stay visible. What is typed applies at once, to every selected TextDraw,
 * and everything typed in one stay in the field is one step.
 *
 * The game has no line break but its own token, so Enter types ~n~, and a line break that is pasted becomes one.
 * Under the field stands how many bytes the text is, of how many the game takes: 799, or 63 for the text of a sprite,
 * which names a texture. The count is shown as an error once it is over.
 * Texts that differ show as Mixed, and typing then gives one text to all.
 *
 * The text of a sprite names a texture of the game. Once files of the user's game are known, sprites are offered
 * the textures to pick from in place of the hint, and picking one is one step. Typing the name still works.
 *
 * @param props - The text property props
 * @returns The rendered field and its count
 */
function TextProperty(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const text = getShared(textdraws, TEXT_FIELD.read);
  const sprites = textdraws.every(textdraw => isSpriteFont(textdraw.font));
  const pickable = useGameStore(state => sprites && (state.game?.libraries.length ?? 0) > 0);
  const limit = sprites ? MAX_SPRITE_TEXT_LENGTH : MAX_TEXT_LENGTH;
  const length = isMixed(text) ? null : text.length;
  const stayRef = useRef("");

  /**
   * @description
   * Give the selected TextDraws a text, as part of the step of this stay in the field
   *
   * @param typed - The text as the field holds it
   */
  const apply = (typed: string): void => {
    changeSelection(TEXT_FIELD.action, toSetEdit(TEXT_FIELD, typed.replace(/\r?\n/g, LINE_BREAK)), stayRef.current);
  };

  /**
   * @description
   * Type the token of a line break on Enter, where the caret is, in place of what is selected
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    const field = event.currentTarget;

    event.preventDefault();
    field.setRangeText(LINE_BREAK, field.selectionStart, field.selectionEnd, "end");
    apply(field.value);
  };

  return (
    <div className="flex flex-col gap-1">
      <Textarea
        aria-label="Text"
        spellCheck={false}
        autoComplete="off"
        rows={3}
        value={isMixed(text) ? "" : text}
        placeholder={isMixed(text) ? "Mixed" : undefined}
        className="max-h-40 font-mono leading-4 break-all"
        onFocus={() => {
          stayRef.current = `text-${++stays}`;
        }}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => apply(event.target.value)}
        onKeyDown={onKeyDown}
      />

      <div className="flex items-center justify-between gap-2 text-[0.6875rem] leading-4 text-muted-foreground">
        {pickable
          ? <SpritePicker text={text} onPick={picked => changeSelection(TEXT_FIELD.action, toSetEdit(TEXT_FIELD, picked))} />
          : <span>Enter types ~n~, a new line</span>}

        <span
          aria-label={length === null ? "The texts differ" : `${length} of ${limit} bytes`}
          className={cn("shrink-0 tabular-nums", length !== null && length > limit && "text-destructive")}
        >
          {length === null ? "Mixed" : `${length} / ${limit}`}
        </span>
      </div>
    </div>
  );
}

export default TextProperty;
