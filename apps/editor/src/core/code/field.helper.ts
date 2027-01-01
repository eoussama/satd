import type { Extension } from "@codemirror/state";
import type { KeyBinding, ViewUpdate } from "@codemirror/view";

import type { ICodeFieldOptions } from "../types/code.type.ts";

import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import {
  addCursorAbove,
  addCursorBelow,
  copyLineDown,
  copyLineUp,
  cursorMatchingBracket,
  deleteLine,
  indentLess,
  indentMore,
  insertBlankLine,
  moveLineDown,
  moveLineUp,
  selectLine,
  standardKeymap,
  toggleBlockComment,
  toggleComment,
} from "@codemirror/commands";
import { bracketMatching } from "@codemirror/language";
import { highlightSelectionMatches, search, searchKeymap, searchPanelOpen } from "@codemirror/search";
import { EditorState, Prec } from "@codemirror/state";
import { drawSelection, EditorView, highlightActiveLineGutter, keymap, lineNumbers, placeholder, rectangularSelection, ViewPlugin } from "@codemirror/view";
import { t } from "@satd/language";
import { CODE_LINE_HEIGHT, CODE_PADDING } from "../consts/code.const.ts";



/*
 * The one editor of code there is, for whatever code it is given: Pawn that is imported, and the text of a document.
 * What it looks like is taken from the tokens of styles/main.css. What it knows of the code is for whoever makes one.
 */

/**
 * @description
 * A tint of the color of what is selected, over whatever is under it
 *
 * @param share - How much of the color there is, in percent
 * @returns The color, as CSS
 */
function tint(share: number): string {
  return `color-mix(in srgb, var(--tint) ${share}%, transparent)`;
}

/**
 * @description
 * What a field of code looks like. Every color CodeMirror has of its own for a dark or a light field is replaced by a token here,
 * so what it is told of the two shows nowhere, and a field takes another look with the page, without being told.
 */
const LOOK: Extension = EditorView.theme({
  "&.cm-editor": { height: "100%", backgroundColor: "var(--stage)", color: "var(--foreground)", fontSize: "12px" },
  "&.cm-focused": { outline: "none" },
  // The frame of the focus lies over the numbers of the lines and the search too, which an outline of the field would be under.
  "[data-keyboard] &.cm-focused::after": { position: "absolute", inset: "0", zIndex: "301", border: "2px solid var(--ring)", content: "''", pointerEvents: "none" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: `${CODE_LINE_HEIGHT}px`, overscrollBehavior: "contain" },
  ".cm-content": { padding: `${CODE_PADDING}px 0`, caretColor: "var(--foreground)", cursor: "text", userSelect: "text" },
  ".cm-line": { padding: "0 16px 0 6px" },
  ".cm-picked": { backgroundColor: tint(14), boxShadow: "inset 2px 0 0 var(--primary)" },
  ".cm-placeholder": { color: "var(--muted-foreground)" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--foreground)" },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": { backgroundColor: tint(30) },
  ".cm-selectionMatch": { backgroundColor: "var(--accent)" },
  "&.cm-focused .cm-matchingBracket": { backgroundColor: "var(--accent)", outline: "1px solid var(--input)" },
  "&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "transparent" },

  ".cm-gutters": { backgroundColor: "var(--stage)", color: "var(--code-comment)", border: "none" },
  ".cm-lineNumbers .cm-gutterElement": { minWidth: "32px", padding: "0 4px 0 8px", fontVariantNumeric: "tabular-nums" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--foreground)" },

  ".cm-tooltip": { zIndex: "60", overflow: "hidden", backgroundColor: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--edge)", borderRadius: "calc(var(--radius) + 2px)", boxShadow: "var(--float)" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul": { maxHeight: "15em", padding: "4px", fontFamily: "var(--font-mono)", fontSize: "12px" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li": { display: "flex", alignItems: "center", gap: "8px", minHeight: "24px", padding: "0 8px", borderRadius: "calc(var(--radius) - 2px)", lineHeight: "24px" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--accent)", color: "var(--accent-foreground)", outline: "2px solid var(--ring)", outlineOffset: "-2px" },
  ".cm-completionMatchedText": { textDecoration: "none", color: "var(--foreground)", fontWeight: "700" },
  ".cm-completionDetail": { marginLeft: "auto", paddingLeft: "12px", color: "var(--muted-foreground)", fontStyle: "normal" },
  ".cm-tooltip.cm-completionInfo": { width: "max-content", maxWidth: "260px", padding: "6px 10px", fontFamily: "var(--font-sans)", fontSize: "12px", lineHeight: "16px" },

  ".cm-panels": { backgroundColor: "var(--panel)", color: "var(--foreground)" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid var(--border)" },
  ".cm-searchMatch": { backgroundColor: "var(--found)" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "var(--found-current)" },
  ".cm-panel.cm-search": { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px", padding: "6px 34px 6px 8px", fontFamily: "var(--font-sans)" },
  // What replaces stands on a line of its own, however wide the field is. A line break does not end a line here, so something with no height does.
  ".cm-panel.cm-search br": { display: "none" },
  ".cm-panel.cm-search::after": { flexBasis: "100%", height: "0", marginTop: "-4px", content: "''", order: "1" },
  ".cm-panel.cm-search [name=replace], .cm-panel.cm-search [name=replaceAll]": { order: "2" },
  ".cm-panel.cm-search .cm-textfield": { flex: "1 1 120px", minWidth: "0", height: "24px", margin: "0", padding: "0 8px", backgroundColor: "transparent", color: "inherit", border: "1px solid var(--input)", borderRadius: "calc(var(--radius) - 2px)", fontSize: "12px", outline: "none" },
  ".cm-panel.cm-search .cm-textfield:focus-visible": { outline: "2px solid var(--ring)", outlineOffset: "-1px" },
  ".cm-panel.cm-search .cm-button": { height: "24px", margin: "0", padding: "0 8px", backgroundColor: "var(--secondary)", backgroundImage: "none", color: "inherit", border: "none", borderRadius: "calc(var(--radius) - 2px)", fontSize: "12px" },
  ".cm-panel.cm-search .cm-button:hover": { backgroundColor: "var(--accent)" },
  ".cm-panel.cm-search .cm-button:focus-visible, .cm-panel.cm-search [name=close]:focus-visible": { outline: "2px solid var(--ring)" },
  ".cm-panel.cm-search label": { display: "inline-flex", alignItems: "center", gap: "4px", margin: "0 4px 0 0", color: "var(--muted-foreground)", fontSize: "12px" },
  ".cm-panel.cm-search [type=checkbox]": { margin: "0", accentColor: "var(--primary)" },
  ".cm-panel.cm-search [name=close]": { top: "6px", right: "6px", width: "24px", height: "24px", margin: "0", color: "var(--muted-foreground)", borderRadius: "calc(var(--radius) - 2px)", fontSize: "16px", lineHeight: "22px" },
  ".cm-panel.cm-search [name=close]:hover": { backgroundColor: "var(--accent)", color: "var(--foreground)" },
}, { dark: true });

/**
 * @description
 * What the search says, in the voice of the editor
 */
const PHRASES = {
  "next": t("code.field.next"),
  "previous": t("code.field.previous"),
  "all": t("code.field.all"),
  "match case": t("code.field.matchCase"),
  "regexp": t("code.field.pattern"),
  "by word": t("code.field.wholeWord"),
  "replace": t("code.field.replace"),
  "replace all": t("code.field.replaceAll"),
  "close": t("code.closeTheSearch"),
};

/**
 * @description
 * The keys an editor of code has beyond those of any field. What the editor around it has a shortcut for is not among them.
 */
const KEYS: ReadonlyArray<KeyBinding> = [
  { key: "Alt-ArrowUp", run: moveLineUp, shift: copyLineUp },
  { key: "Alt-ArrowDown", run: moveLineDown, shift: copyLineDown },
  { key: "Mod-Alt-ArrowUp", run: addCursorAbove },
  { key: "Mod-Alt-ArrowDown", run: addCursorBelow },
  { key: "Mod-Enter", run: insertBlankLine },
  { key: "Mod-l", run: selectLine, preventDefault: true },
  { key: "Mod-[", run: indentLess, preventDefault: true },
  { key: "Mod-]", run: indentMore, preventDefault: true },
  { key: "Shift-Mod-k", run: deleteLine },
  { key: "Shift-Mod-\\", run: cursorMatchingBracket },
  { key: "Mod-/", run: toggleComment },
  { key: "Alt-A", run: toggleBlockComment },
];

/**
 * @description
 * Keep an Escape the field did something with to the field: one that closes the search closes nothing the field stands in, such as a dialog
 */
const OWN_ESCAPE = ViewPlugin.define((view) => {
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && event.defaultPrevented) {
      event.stopPropagation();
    }
  };

  view.dom.addEventListener("keydown", onKeyDown);

  return { destroy: () => view.dom.removeEventListener("keydown", onKeyDown) };
});

/**
 * @description
 * Have what is pressed in the search say that the Tab key stops at it, once the search is made: Safari goes past what does not say so
 */
const SEARCH_STOPS = Prec.lowest(ViewPlugin.define(view => ({
  update: ({ startState, state }: ViewUpdate): void => {
    if (searchPanelOpen(state) && !searchPanelOpen(startState)) {
      view.dom.querySelectorAll<HTMLElement>(".cm-search :is(button, [type=checkbox])").forEach(control => control.setAttribute("tabindex", "0"));
    }
  },
})));

/**
 * @description
 * Check if what is done with the clipboard is meant for something else than the field. A browser tells of a paste where something is selected,
 * which stays so in the field when the canvas takes the focus: a TextDraw that is pasted on the canvas would be typed over it as well.
 *
 * @param _event - The event, as the browser tells of it
 * @param view - The field
 * @returns True if the field does not have the focus, for the event to do nothing to it, false otherwise
 */
function isElsewhere(_event: ClipboardEvent, view: EditorView): boolean {
  return view.root.activeElement !== view.contentDOM;
}

/**
 * @description
 * Make what every field of code has: its look, the numbers of its lines, brackets that close and match, more than one caret,
 * a search, and the keys of an editor of code. The Tab key is left to whoever makes the field, and Escape and Tab always leave it.
 *
 * @param options - What tells the field from others
 * @returns What to make the field with
 */
export function createCodeField(options: ICodeFieldOptions): Extension {
  const { description, hint, isFirst, isSettled, label } = options;

  return [
    LOOK,
    lineNumbers(),
    highlightActiveLineGutter(),
    drawSelection(),
    rectangularSelection(),
    EditorState.allowMultipleSelections.of(true),
    bracketMatching(),
    closeBrackets(),
    highlightSelectionMatches({ minSelectionLength: 2 }),
    search({ top: true }),
    SEARCH_STOPS,
    OWN_ESCAPE,
    EditorState.phrases.of(PHRASES),
    hint === undefined ? [] : placeholder(hint),
    keymap.of([...KEYS, ...closeBracketsKeymap, ...searchKeymap, ...standardKeymap]),
    EditorView.contentAttributes.of({
      // What is typed in is a stop of the Tab key anyway. It says so for whoever looks for the stops, as the keys do that go to a panel.
      "tabindex": "0",
      "aria-label": label,
      "spellcheck": "false",
      "autocorrect": "off",
      "autocapitalize": "off",
      ...description !== undefined && { "aria-description": description },
      ...isFirst && { "data-first-focus": "" },
      ...isSettled && { "data-settled": "" },
    }),
    // A file that is dropped on the field is dropped on the window, which knows what to do with it. Here its bytes would be typed.
    EditorView.domEventHandlers({ drop: event => (event.dataTransfer?.files.length ?? 0) > 0, cut: isElsewhere, paste: isElsewhere }),
  ];
}
