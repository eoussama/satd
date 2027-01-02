/**
 * @description
 * What can go wrong between a TextDraw and its Pawn code, in either direction
 */
export const EPawnIssueCode = {
  /**
   * @description
   * A text holds a character the game has no byte for.
   * It is left out of the string that is written, as it is left out of what is drawn.
   */
  UNENCODABLE_CHARACTER: "unencodable-character",

  /**
   * @description
   * A number cannot be written as it is: it is not finite, it is not whole where a whole number is taken,
   * it is not a color, or it is a font or an alignment the game does not have.
   * What is written in its place is told in the message.
   */
  INVALID_NUMBER: "invalid-number",

  /**
   * @description
   * A float is written in a style that does not hold it: the compiler reads the text as another float32,
   * next to the one that was meant. The classic six decimals lose one float in two below 16, and a fixed
   * count of decimals loses whatever needs more. The shortest style holds every float.
   */
  INEXACT_FLOAT: "inexact-float",

  /**
   * @description
   * A name is not a valid Pawn symbol, or another TextDraw or the code around it has it already.
   * The TextDraw is exported under another name, told in the message. So is a color whose #define line would have a name the code has, and a function.
   */
  NAME_CHANGED: "name-changed",

  /**
   * @description
   * Code is written under the names of a script, and the TextDraw cannot have one: it was made since, it is a copy,
   * it is no longer of the kind the script keeps, or its variable is another one of a name the code can declare only once. It is kept in a free place of an array of the script,
   * or in a variable of its own. Which it is, is told in the message.
   */
  ADDED_TEXTDRAW: "added-textdraw",

  /**
   * @description
   * The same, where the array the TextDraw would be kept in has no place left.
   * It is kept in a variable of its own, so whatever the script does with all of the array leaves it out.
   */
  ARRAY_FULL: "array-full",

  /**
   * @description
   * A script keeps several TextDraws in one variable, one after the other, or in several variables of one name, of which the code declares one.
   * The variable holds the last one that is created.
   */
  SHARED_VARIABLE: "shared-variable",

  /**
   * @description
   * The code a TextDraw was read from does not declare its variable. It is declared here as such a variable usually is,
   * or left to the script where its handle does not tell how.
   */
  UNDECLARED_VARIABLE: "undeclared-variable",

  /**
   * @description
   * What is written as it was given has names that neither the code nor an include declares, such as a constant or the index
   * of a loop: the code compiles in the script it is from. An export lists the names, and whoever knows the includes tells of them.
   */
  SCRIPT_NAMES: "script-names",

  /**
   * @description
   * The functions a gamemode calls are not written, since the script creates a global TextDraw for each player,
   * and they create what is the same for everybody once.
   */
  NO_GAMEMODE: "no-gamemode",

  /**
   * @description
   * A line of the exported code is longer than the compiler reads, which is 4094 characters with its ending:
   * 4093 before a line feed, and 4092 before a carriage return and a line feed.
   * A text of the 799 bytes the game takes fills 3995 of them when every byte is an escape, so it takes a
   * longer text, or a long handle beside a full one, to get there. The compiler's own message names no TextDraw.
   */
  LINE_TOO_LONG: "line-too-long",

  /**
   * @description
   * A text that is written as it is given has format arguments after it, and the code is for SA-MP.
   * Only open.mp fills a text in. The functions of SA-MP take the text alone: the compiler warns that the number of
   * arguments is not theirs, and no player sees the text filled in.
   */
  FORMAT_ARGUMENTS: "format-arguments",

  /**
   * @description
   * The code changes the compiler's escape character with #pragma ctrlchar.
   * Its strings cannot be told from the rest without guessing, so nothing of it is read.
   */
  ESCAPE_CHARACTER_CHANGED: "escape-character-changed",

  /**
   * @description
   * A comment that starts with a slash and an asterisk is never closed, so everything after it is a comment.
   */
  UNTERMINATED_COMMENT: "unterminated-comment",

  /**
   * @description
   * A string or a character constant is not closed on its line.
   */
  UNTERMINATED_STRING: "unterminated-string",

  /**
   * @description
   * A call opens a parenthesis that nothing closes, so its arguments run to the end of the code.
   * The call is not read.
   */
  UNBALANCED_CALL: "unbalanced-call",

  /**
   * @description
   * An argument is computed: its value is not in the text. It is a variable, a call, arithmetic on either,
   * or a text with format arguments after it.
   * The TextDraw is left its default for it, and the argument is to be written back as it is.
   */
  COMPUTED_ARGUMENT: "computed-argument",

  /**
   * @description
   * A text holds a byte the game's set has no character for, such as a control byte or one above 175.
   * The byte is kept: the TextDraw holds the character that stands in for it, which is written back as the same byte.
   * It is often an accented letter typed in another character set, which the game's fonts draw as something else or not at all.
   */
  UNKNOWN_BYTE: "unknown-byte",

  /**
   * @description
   * A call sets alignment 0, which is what a TextDraw has before any alignment is set.
   * The client draws it as left, and the TextDraw is given left.
   */
  ALIGNMENT_NOT_SET: "alignment-not-set",

  /**
   * @description
   * A call sets an alignment that is none of 0, 1, 2 and 3.
   * The server sends flags nobody set for it. The TextDraw is left its default, and the argument is to be
   * written back as it is.
   */
  UNSUPPORTED_ALIGNMENT: "unsupported-alignment",

  /**
   * @description
   * A call sets a font that is none of 0 to 5.
   * The game has no such font. The TextDraw is left its default, and the argument is to be written back as it is.
   */
  UNSUPPORTED_FONT: "unsupported-font",

  /**
   * @description
   * A float is passed where a whole number is taken, or a whole number with a tag of its own, such as true, where a
   * float is. The compiler warns and passes the bits unchanged, so 1.0 arrives as 1065353216.
   * The TextDraw is given what the bits make, as the game is.
   * A whole number without a tag is no such case: the compiler makes the float 320.0 of 320 where one is taken.
   */
  TAG_MISMATCH: "tag-mismatch",

  /**
   * @description
   * A float is given by bits that make no number, or an infinite one, as Float:-6 is: the tag has the compiler take
   * the bits of the whole number for those of a float.
   * No TextDraw can hold that. It is left its default, and the argument is to be written back as it is.
   */
  NOT_FINITE: "not-finite",

  /**
   * @description
   * A float is written with an exponent that builds of the compiler do not raise alike:
   * a negative one, or one above 4. The TextDraw is given the value the number has in arithmetic.
   */
  UNRELIABLE_EXPONENT: "unreliable-exponent",

  /**
   * @description
   * A call leaves out an argument the function has no value for.
   * With an underscore in its place the call does not compile. With nothing there the compiler only warns, and the
   * function is left to whatever lies where the argument would be. What it would have set is not read.
   */
  MISSING_ARGUMENT: "missing-argument",

  /**
   * @description
   * A call passes more arguments than the function takes, or one under a name the function does not have.
   * What it passes beyond is not read.
   */
  UNEXPECTED_ARGUMENT: "unexpected-argument",

  /**
   * @description
   * A call cannot be given to a TextDraw: it creates one and keeps its handle nowhere the text shows,
   * it names a handle that no create in the text has, or it is for another player than the one the TextDraw is created for.
   * It is kept among the statements that belong to no TextDraw.
   */
  UNATTRIBUTED_CALL: "unattributed-call",

  /**
   * @description
   * A TextDraw is created for a player that is given as a number, and used for one that is given by a name, such as 0 and playerid.
   * The two are taken for one player. Where the script means another, it uses a TextDraw that player does not have.
   */
  PLAYER_MISMATCH: "player-mismatch",

  /**
   * @description
   * A create runs in a loop, so the one statement makes several TextDraws.
   * It is read as one.
   */
  CREATE_IN_LOOP: "create-in-loop",

  /**
   * @description
   * A create runs under a condition the script decides while it runs, so the TextDraw is not always made.
   */
  CONDITIONAL_CREATE: "conditional-create",
} as const;

export type TPawnIssueCode = (typeof EPawnIssueCode)[keyof typeof EPawnIssueCode];
