import type { EditorView } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";
import type { ISheetChange, ISheetPalette, ISheetRange, ISheetSettings, TSheetProblemCode, TSheetProperty, TSheetScalar, TSheetValueKind } from "@satd/dsl";
import type { ICopy, IDocument, IGroup, INamedColor, IPalette, IPiece, ITextDraw, TColor, TSeverity } from "@satd/model";

import type { ICodeSpan } from "./code.type.ts";



/**
 * @description
 * The rule of a TextDraw as the text has it: where it stands, and what it says of which TextDraw it is
 */
export interface ISheetPlace extends ISheetRange {

  /**
   * @description
   * The id its TextDraw has
   */
  readonly id: string;

  /**
   * @description
   * The name of its TextDraw
   */
  readonly name: string;

  /**
   * @description
   * Where its name stands
   */
  readonly head: ISheetRange;

  /**
   * @description
   * Where its opening brace stands
   */
  readonly open: number;

  /**
   * @description
   * Whether it has a closing brace of its own, which is then its last character
   */
  readonly closed: boolean;

  /**
   * @description
   * The group it stands in, as its place among the groups, or null when it stands in none
   */
  readonly group: TNullable<number>;

  /**
   * @description
   * The id it writes on a line of its own, though a rule above may have it, or null when it leaves it to its name
   */
  readonly claim: TNullable<string>;

  /**
   * @description
   * The values it writes, or has from a group around it, that could not be read, each as its property and which of the numbers of the property it is,
   * as in "position 1". The text says nothing of them: see "What a line that cannot be read says" in reading.helper.ts.
   */
  readonly unsaid: ReadonlyArray<string>;

  /**
   * @description
   * Whether it says which part of a prefab it is where that means nothing, as outside every copy. It is left out for one that does not.
   */
  readonly isLoose?: true;
}

/**
 * @description
 * A declaration of a group of the text
 */
export interface ISheetLine extends ISheetRange {

  /**
   * @description
   * The property it sets, or null when its name is that of none
   */
  readonly property: TNullable<TSheetProperty>;
}

/**
 * @description
 * A group of the text, and where it stands
 */
export interface ISheetCluster extends ISheetRange {

  /**
   * @description
   * The id of the group of the document it is, or null when no rule stands in it: the document has no such group
   */
  readonly id: TNullable<string>;

  /**
   * @description
   * The id it writes, though a group above may have it, or null when it leaves its id to its name
   */
  readonly claim: TNullable<string>;

  /**
   * @description
   * The name it is given, or null when it is given none
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * Where its at-word and its name stand
   */
  readonly head: ISheetRange;

  /**
   * @description
   * Where its opening brace stands
   */
  readonly open: number;

  /**
   * @description
   * Whether it has a closing brace of its own, which is then its last character
   */
  readonly closed: boolean;

  /**
   * @description
   * The group it stands in, as its place among the groups, or null when it stands in none
   */
  readonly parent: TNullable<number>;

  /**
   * @description
   * Where its declarations stand: its origin, what its rules share and what it says of the prefab it is a copy of, or of what it is that is ready-made
   */
  readonly declarations: ReadonlyArray<ISheetLine>;

  /**
   * @description
   * What it says of the prefab it is a copy of, left out where that is nothing
   */
  readonly copy?: ICopy;

  /**
   * @description
   * Which part of the prefab it says it is, in the copy it stands in, left out where it says none
   */
  readonly part?: string;

  /**
   * @description
   * What it says it is of what comes ready-made, left out where that is nothing
   */
  readonly piece?: IPiece;

  /**
   * @description
   * Whether something of what it says of that cannot be read. It is what it was before then. It is left out where all of it can.
   */
  readonly isUnread?: true;
}

/**
 * @description
 * What a named value of the text holds, once it is worked out
 */
export interface ISheetHeld {

  /**
   * @description
   * What it is: a number, a color, a text or a word
   */
  readonly kind: TSheetValueKind;

  /**
   * @description
   * The number, the color as a number, or the characters of the text or of the word
   */
  readonly value: TSheetScalar;

  /**
   * @description
   * The color of a palette it is, by the ids the text gives those, left out for one that is of none
   */
  readonly named?: INamedColor;

  /**
   * @description
   * The setting of a prefab it is, by its id, left out for one that is none
   */
  readonly setting?: string;
}

/**
 * @description
 * One thing wrong with the text, and where it stands
 */
export interface ISheetFault extends ISheetRange {

  /**
   * @description
   * What is wrong, for code to tell one from another
   */
  readonly code: TSheetProblemCode;

  /**
   * @description
   * How much it matters
   */
  readonly severity: TSeverity;

  /**
   * @description
   * What is wrong and what was done about it, in plain words
   */
  readonly message: string;
}

/**
 * @description
 * What a text says: its TextDraws, what is wrong with it, and where everything in it stands.
 * It is what @satd/dsl reads, kept in a form that can be brought up to date with what is typed without reading all of the text again.
 */
export interface ISheetReading {

  /**
   * @description
   * The text itself. Its lines end with a line feed.
   */
  readonly source: string;

  /**
   * @description
   * What the text calls the document, or null when it does not name it
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * Where the text that names the document stands, quotes included, or null when there is none
   */
  readonly title: TNullable<ISheetRange>;

  /**
   * @description
   * The TextDraws, each as its rule says it
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The rule of each TextDraw, in the same order, which is the order of the text
   */
  readonly rules: ReadonlyArray<ISheetPlace>;

  /**
   * @description
   * The groups, in the order of the text
   */
  readonly groups: ReadonlyArray<ISheetCluster>;

  /**
   * @description
   * The palettes, in the order they are written, with their colors
   */
  readonly palettes: ReadonlyArray<ISheetPalette>;

  /**
   * @description
   * The blocks of the settings of a prefab, in the order they are written. There is one unless the user wrote more, and none in most texts.
   */
  readonly settings: ReadonlyArray<ISheetSettings>;

  /**
   * @description
   * The statements outside every block that are neither a rule nor a group: the name of the document, the named values, the palettes and the settings
   */
  readonly statements: ReadonlyArray<ISheetRange>;

  /**
   * @description
   * What each named value holds that is defined outside every palette, dollar sign included, in the order they are first defined.
   * One whose definition could not be read holds null.
   */
  readonly variables: ReadonlyMap<string, TNullable<ISheetHeld>>;

  /**
   * @description
   * What is wrong with the text, in the order it stands in it
   */
  readonly faults: ReadonlyArray<ISheetFault>;
}

/**
 * @description
 * A part of a text with what it depends on written around it
 */
export interface ISheetFragment {

  /**
   * @description
   * The text of the part and of what stands around it
   */
  readonly source: string;

  /**
   * @description
   * Where the part stands in it
   */
  readonly range: ISheetRange;

  /**
   * @description
   * How many groups are written around it, which are the first of its groups
   */
  readonly depth: number;
}

/**
 * @description
 * What a text says, and the document that was made of it, or that it was written for
 */
export interface ISheetSaid {

  /**
   * @description
   * What the text says
   */
  readonly reading: ISheetReading;

  /**
   * @description
   * The document. It has what the text says, and where the text has a value nobody can read, the value it had before.
   */
  readonly document: IDocument;
}

/**
 * @description
 * What stands right around a part of a text that is made a text of its own, for what is written into it to be written as it would be there
 */
export interface ISheetFrame {

  /**
   * @description
   * What the text indents by
   */
  readonly unit?: string;

  /**
   * @description
   * What the line the part starts on is indented by
   */
  readonly indent?: string;

  /**
   * @description
   * What is written after the part, such as a brace it is missing
   */
  readonly lent?: string;

  /**
   * @description
   * Whether something is to be written into the part that follows a color of a palette or takes a setting, whose names it needs then
   */
  readonly isFollowing?: boolean;
}

/**
 * @description
 * What was read of a part of a text, with every place told from the start of the part
 */
export interface ISheetPart {

  /**
   * @description
   * The TextDraws, whose ids are told as if there were no others
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The rules, whose groups are counted from the first group of the part, with the group the part stands in as null
   */
  readonly rules: ReadonlyArray<ISheetPlace>;

  /**
   * @description
   * The groups, counted the same way
   */
  readonly groups: ReadonlyArray<ISheetCluster>;

  /**
   * @description
   * What is wrong in the part
   */
  readonly faults: ReadonlyArray<ISheetFault>;
}

/**
 * @description
 * A rule that was changed in place, for what was read of a text to be brought up to date with it
 */
export interface ISheetPatch {

  /**
   * @description
   * Which rule it is, by its place among the rules
   */
  readonly index: number;

  /**
   * @description
   * The rule as it is now, with every place told from its start
   */
  readonly rule: ISheetPlace;

  /**
   * @description
   * Its TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What is wrong in it, told the same way
   */
  readonly faults: ReadonlyArray<ISheetFault>;

  /**
   * @description
   * How much longer it is than it was
   */
  readonly by: number;
}

/**
 * @description
 * A value of a rule that followed a named value or arithmetic, and had the value itself written in its place
 */
export interface ISheetDetachment {

  /**
   * @description
   * The name of the TextDraw of the rule
   */
  readonly name: string;

  /**
   * @description
   * The property the value is of
   */
  readonly property: TSheetProperty;
}

/**
 * @description
 * A text after a change of its document was written into it
 */
export interface ISheetWritten {

  /**
   * @description
   * What the new text says
   */
  readonly reading: ISheetReading;

  /**
   * @description
   * What to replace in the old text to get the new one, in the order of the old text, none over another
   */
  readonly changes: ReadonlyArray<ISheetChange>;

  /**
   * @description
   * What the text the user typed last says, with the TextDraws that go by other ids now under those
   */
  readonly typed: TNullable<ISheetReading>;

  /**
   * @description
   * What no longer follows a named value or arithmetic, since what was changed on the canvas is one value and not the name
   */
  readonly detached: ReadonlyArray<ISheetDetachment>;

  /**
   * @description
   * Whether the whole text was printed anew, because the change could not be written in place
   */
  readonly reprinted: boolean;
}

/**
 * @description
 * A text the user typed that the document does not say yet
 */
export interface ISheetDraft {

  /**
   * @description
   * The text
   */
  readonly source: string;

  /**
   * @description
   * What it says, or null when it is yet to be read
   */
  readonly reading: TNullable<ISheetReading>;
}

/**
 * @description
 * How something was typed in the text
 */
export interface ISheetTyping {

  /**
   * @description
   * What tells what belongs together and is one step of the history, such as the colors a drag over the picker goes through,
   * or null for what is typed
   */
  readonly key: TNullable<string>;

  /**
   * @description
   * Whether it goes on with what was typed right before it, as a letter does and a paste does not
   */
  readonly joins: boolean;

  /**
   * @description
   * Where what is selected in the text starts after it, which is where the caret is when nothing is
   */
  readonly from: number;

  /**
   * @description
   * Where what is selected in the text ends
   */
  readonly to: number;
}

/**
 * @description
 * A color where it is written in the text
 */
export interface ISheetColorSpot extends ISheetRange {

  /**
   * @description
   * The color
   */
  readonly color: TColor;
}

/**
 * @description
 * What a part of the text looks like: which of it has a color of its own, and the colors that are written there
 */
export interface ISheetLook {

  /**
   * @description
   * The stretches that have a color, in the order they stand in the text
   */
  readonly spans: ReadonlyArray<ICodeSpan>;

  /**
   * @description
   * The colors that are written there, in the same order
   */
  readonly colors: ReadonlyArray<ISheetColorSpot>;
}

/**
 * @description
 * What is said of a word of the text
 */
export interface ISheetHint {

  /**
   * @description
   * What is written after it
   */
  readonly takes: string;

  /**
   * @description
   * What it means, in a line
   */
  readonly means: string;
}

/**
 * @description
 * Something the text can go on with where the caret is
 */
export interface ISheetSuggestion {

  /**
   * @description
   * What is listed, and looked for in what is typed
   */
  readonly label: string;

  /**
   * @description
   * What is typed in the place of what stands there, which is the label unless given
   */
  readonly insert?: string;

  /**
   * @description
   * How many characters before the end of that the caret goes, none unless given
   */
  readonly back?: number;

  /**
   * @description
   * What stands beside it in the list, such as what a named value holds
   */
  readonly detail?: string;

  /**
   * @description
   * What it means, in a line
   */
  readonly info?: string;

  /**
   * @description
   * The color it is, for one that is a color
   */
  readonly color?: TColor;

  /**
   * @description
   * The palette the text is to have for it, left out for one the text needs nothing else for
   */
  readonly palette?: IPalette;
}

/**
 * @description
 * What the text can go on with where the caret is, and what of it is typed already
 */
export interface ISheetSuggestions {

  /**
   * @description
   * Where what is typed already starts
   */
  readonly from: number;

  /**
   * @description
   * What it can go on with, what is most likely first
   */
  readonly options: ReadonlyArray<ISheetSuggestion>;
}

/**
 * @description
 * What there is to pick from beyond the text, as far as the editor knows it
 */
export interface ISheetKnowledge {

  /**
   * @description
   * The textures a sprite can name, each as library:texture
   */
  readonly sprites: ReadonlyArray<string>;

  /**
   * @description
   * The models a preview can show, each with its number and its name
   */
  readonly models: ReadonlyArray<ISheetModel>;

  /**
   * @description
   * The palettes of the browser that the document does not have
   */
  readonly palettes: ReadonlyArray<IPalette>;

  /**
   * @description
   * Whether the document is a prefab, whose text can have settings. It is none unless it is said.
   */
  readonly isPrefab?: boolean;
}

/**
 * @description
 * A model a preview can show
 */
export interface ISheetModel {

  /**
   * @description
   * Its number
   */
  readonly id: number;

  /**
   * @description
   * What people call it
   */
  readonly name: string;
}

/**
 * @description
 * What there is to say of a word of the text, and where it stands
 */
export interface ISheetTip extends ISheetRange {

  /**
   * @description
   * The word, with what it takes
   */
  readonly title: string;

  /**
   * @description
   * What it means
   */
  readonly text: string;
}

/**
 * @description
 * What the field is asked for by whoever makes it
 */
export interface ISheetFieldOptions {

  /**
   * @description
   * What the text indents by
   */
  readonly unit: string;

  /**
   * @description
   * Opens the picker of colors for a color of the text
   *
   * @param view - The field
   * @param spot - The color, and where it stands
   * @param element - The square before it
   */
  readonly onPick: (view: EditorView, spot: ISheetColorSpot, element: HTMLElement) => void;

  /**
   * @description
   * Tells what there is to pick from beyond the text
   */
  readonly readKnowledge: () => ISheetKnowledge;

  /**
   * @description
   * Tells what the text said when it was read last
   */
  readonly readLast: () => TNullable<ISheetReading>;
}

/**
 * @description
 * Something wrong with the text, as it is listed under it
 */
export interface ISheetProblemLine extends ISheetFault {

  /**
   * @description
   * The line it starts on, counted from 1
   */
  readonly line: number;

  /**
   * @description
   * The name of the TextDraw whose rule it is in, or null outside of every rule
   */
  readonly name: TNullable<string>;
}

/**
 * @description
 * A color of the text that is being picked anew, and where the picker goes
 */
export interface ISheetPickedColor {

  /**
   * @description
   * The color as it is written now
   */
  readonly color: TColor;

  /**
   * @description
   * Tells where the color shows in the window, for the picker to stand beside
   */
  readonly place: () => DOMRect;
}

/**
 * @description
 * What a field of the text tells whoever shows it
 */
export interface ISheetListeners {

  /**
   * @description
   * Called with what is wrong with the text, each time that changes. What is wrong on the line that is being typed is told once the typing rests.
   *
   * @param problems - What is wrong, in the order of the text
   */
  readonly onProblems: (problems: ReadonlyArray<ISheetProblemLine>) => void;

  /**
   * @description
   * Called when a color of the text is to be picked anew
   *
   * @param picked - The color
   */
  readonly onColor: (picked: ISheetPickedColor) => void;
}

/**
 * @description
 * What was read of the text of a document that was copied
 */
export interface IReadSheet {

  /**
   * @description
   * What it calls the document, or null when it leaves that
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * The TextDraws it makes, none where it has nothing but palettes
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The groups they are in, one before those in it
   */
  readonly groups: ReadonlyArray<IGroup>;

  /**
   * @description
   * The palettes it has, whether something in it follows them or not
   */
  readonly palettes: ReadonlyArray<IPalette>;

  /**
   * @description
   * Whether something in it is wrong, and was left out
   */
  readonly isPartial: boolean;
}

/**
 * @description
 * Where the caret was in the text when its field went away
 */
export interface ISheetCaret {

  /**
   * @description
   * The text then, for the place to be found again in what became of it since
   */
  readonly source: string;

  /**
   * @description
   * Where what was selected began
   */
  readonly anchor: number;

  /**
   * @description
   * Where the caret was, which is where that began too while nothing was selected
   */
  readonly head: number;
}

/**
 * @description
 * A field that shows the text of the document, and in which it is typed
 */
export interface ISheetView {

  /**
   * @description
   * Bring something of the text into view with the caret on it, and give the field the focus
   *
   * @param range - Where it stands
   */
  readonly goTo: (range: ISheetRange) => void;

  /**
   * @description
   * Write another color in the place of the one that is being picked
   *
   * @param color - The color
   * @param key - What tells the colors that are one step of the history from others
   */
  readonly paint: (color: TColor, key: string) => void;

  /**
   * @description
   * End the picking of a color, and give the field the focus back
   */
  readonly endColor: () => void;

  /**
   * @description
   * Take the field away, and leave where its caret was for the next one
   */
  readonly dispose: () => void;
}
