# TextDraw sheets

This is the reference for `@satd/dsl`, the package that reads a screen of TextDraws from a text, prints one as a text, and writes a change made on the canvas back into the text a person wrote. The text is called a sheet. A sheet is kept in a file that ends in `.tds`.

A sheet describes a document of `@satd/model`: TextDraws in draw order, each field in the game's own units. What the game makes of the values is not this reference's subject: that is [How the game draws a TextDraw](rendering.md), and what the game refuses is the model's `validateTextDraw` to say.

## Contents

- [What a sheet is for](#what-a-sheet-is-for)
- [A first sheet](#a-first-sheet)
- [The text](#the-text)
- [Syntax](#syntax)
- [Values](#values)
- [Properties](#properties)
- [Named values](#named-values)
- [Palettes](#palettes)
- [Settings of a prefab](#settings-of-a-prefab)
- [Arithmetic](#arithmetic)
- [Groups](#groups)
- [Copies of a prefab](#copies-of-a-prefab)
- [What comes ready-made](#what-comes-ready-made)
- [Ids](#ids)
- [Problems](#problems)
- [The canonical form](#the-canonical-form)
- [Writing a change back](#writing-a-change-back)
- [What the package gives an editor](#what-the-package-gives-an-editor)
- [The six screens](#the-six-screens)
- [From text to picture](#from-text-to-picture)
- [What was left out](#what-was-left-out)
- [Where the rules come from](#where-the-rules-come-from)

## What a sheet is for

- A server developer writes a screen as text and sees it drawn as the game draws it, without starting the game.
- The editor shows the text beside the canvas, and both stay editable. Typing redraws the canvas. A change made on the canvas is written into the text where it belongs, and the rest of the text stays as it was typed.
- A test says "this text is this screen" and compares pictures.
- The text lives in a repository: one property a line, and one way to print a document.

Four rules hold everywhere in this reference.

| Rule                   | What it means                                                                                                                                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| One rule, one TextDraw | Every TextDraw is written by a block of its own, and a block that makes a TextDraw makes one. Nothing generates TextDraws                                                                                                                                                            |
| Left out means default | A field nobody wrote has the value of `DEFAULT_TEXTDRAW`                                                                                                                                                                                                                             |
| It compiles away       | A named value, arithmetic, and what a group shares and where it puts its rules are worked out when the sheet is read. The document does not remember them, and the printer writes none. A group itself stays: it is a group of the document. So does a palette, with what follows it |
| Parsing never throws   | Any string gives a document and a list of problems. A typo costs the least it can: one value, else one line                                                                                                                                                                          |

## A first sheet

```text
// One line of centered text.
welcome {
  text: "Welcome to San Andreas";
  position: 320 200;
  alignment: center;
  outline: 1;
}
```

`welcome` is the name of the TextDraw, which is the Pawn variable it is exported as. The four lines set four fields. The sixteen others are the defaults: the letter size is 0.48 by 1.12, the shadow is 2, the font is 1.

The look is CSS's, because a block of `property: value;` lines is what the owner of a sheet already reads. Where a sheet is not CSS:

- A block makes a TextDraw. It does not select one, and two blocks with one name are two TextDraws.
- Nothing cascades. A value comes from the block itself, else from a group around it, else from the defaults.
- There is no layout and there are no units. A value is the number the game takes.
- A text is escaped as JavaScript escapes it, not as CSS does.

## The text

A sheet is a string of UTF-16 code units. A U+FEFF at its very start is skipped, and counted: what follows it is at offset 1. A line ends at LF, at CR LF or at a lone CR. A space and a tab are blanks. So is every other space of Unicode outside a text, such as the U+00A0 a Mac types for a space while Option is held: it looks the same, and nobody means it. Everything is case-sensitive: properties and keywords are lower case, and hexadecimal digits are either case.

Offsets and lengths count code units, offsets from 0. Lines and columns count from 1, and a tab is one column.

### Comments

| Comment     | Runs                                                         |
| ----------- | ------------------------------------------------------------ |
| `// ...`    | To the end of its line                                       |
| `/* ... */` | To the next `*/`, over any number of lines. It does not nest |

A comment is a blank. A `/*` that nothing closes runs to the end of its own line and no further, so a comment that is being typed hides one line and not the rest of the sheet. When a `*/` stands further down, the comment runs to it and hides what lies between, as in every language that has such comments.

### Tokens

| Token       | Written as                                                                                   | Used for                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Word        | A letter or `_`, then letters, digits, `_` and `-`                                           | Properties, keywords, color names, names                                                             |
| Variable    | `$`, a letter or `_`, then letters, digits and `_`. Then a `.` and another such name, if any | A named value. No hyphen, so `($a-1)` is `$a` minus 1. With a `.`, a color of a [palette](#palettes) |
| At-word     | `@` and a word                                                                               | `@group`, `@name`, `@palette` and `@settings`, the four there are                                    |
| Number      | Digits, digits with a point and digits, or a point and digits                                | `320`, `0.48`, `.5`                                                                                  |
| Color       | `#` and 3, 4, 6 or 8 hexadecimal digits, or `0x` and 8 of them                               | `#F2C14E`, `0x000000B4`                                                                              |
| Text        | Between two double quotes, on one line                                                       | `"Welcome"`                                                                                          |
| Punctuation | `{` `}` `:` `;` `,` `(` `)` `+` `-` `*` `/`                                                  |                                                                                                      |

Letters are the 26 of ASCII. A name that holds anything else is written as a text.

A number has no sign of its own, no exponent and no unit. A number that runs on into a letter, `_`, `%` or a point with no digit after it is not a number: the whole run is one `invalid-number`, as in `12px`, `50%`, `1e5`, `1.2.3` and `5.`.

Every letter, digit and `_` that follows a `#` or a `0x` at once belongs to the color. A run that is not 3, 4, 6 or 8 hexadecimal digits after `#`, or 8 after `0x`, is one `invalid-color`, as in `#12345` and `0xFF0000`. A `0x` color has all eight digits, because Pawn reads `0xFF0000` as `0x00FF0000`, which is invisible, and its `x` is a small one, as Pawn takes no other.

### Texts

A text holds any character as it is, except a double quote, a backslash and a line end.

| Escape  | Gives                                                               |
| ------- | ------------------------------------------------------------------- |
| `\"`    | A double quote                                                      |
| `\\`    | A backslash                                                         |
| `\n`    | U+000A, a line feed                                                 |
| `\r`    | U+000D, a carriage return                                           |
| `\t`    | U+0009, a tab                                                       |
| `\u{H}` | The code point `H`: one to six hexadecimal digits, at most `10FFFF` |

- The language knows nothing of the game's text. `~r~`, `~n~` and `~k~~PED_SPRINT~` are ordinary characters, and so are `$`, `//` and `{` inside a text.
- `\n` is not the game's new line. `~n~` is.
- `\u{D800}` to `\u{DFFF}` give that one code unit, so a text that holds half a surrogate pair can be written.
- A text holds characters, as the model's does. The stand-in of `@satd/fonts` for a byte from 176 to 255 is the character U+E0B0 to U+E0FF, written `\u{E0B0}` to `\u{E0FF}`: the last two digits are the byte.
- A text cannot run over a line end. One that is still open at the end of its line ends there, is reported, and holds what was typed so far.
- A backslash before anything else is reported and kept as a backslash: `"C:\Users"` holds `C:\Users`.
- A text between single quotes is reported as one `invalid-text`.

## Syntax

```text
sheet       = { statement }
statement   = name | definition | palette | settings | group | rule
name        = "@name" TEXT end
definition  = VARIABLE ":" value end
palette     = "@palette" ( WORD | TEXT ) "{" { definition } "}"
settings    = "@settings" "{" { setting } "}"
setting     = VARIABLE ":" value { value } end
group       = "@group" [ WORD | TEXT ] "{" { declaration | group | rule } "}"
rule        = ( WORD | TEXT ) "{" { declaration } "}"
declaration = WORD ":" value { [ "," ] value } end
end         = ";" | a line end | what stands before "}" | the end of the text
value       = TEXT | COLOR | WORD | VARIABLE | number
number      = [ "-" | "+" ] ( NUMBER | VARIABLE | "(" sum ")" )
sum         = product { ( "+" | "-" ) product }
product     = unary { ( "*" | "/" ) unary }
unary       = { "-" | "+" } ( NUMBER | VARIABLE | "(" sum ")" )
```

| Statement               | What it is                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| `@name "Bank";`         | The name of the document. Left out, it is `""`                                                    |
| `$gold: #F2C14E;`       | A [named value](#named-values)                                                                    |
| `@palette Shop { ... }` | A [palette](#palettes): it draws nothing, and holds named colors that go on being followed        |
| `@settings { ... }`     | The [settings of a prefab](#settings-of-a-prefab), which each copy of it can have its own of      |
| `@group panel { ... }`  | A [group](#groups): it draws nothing, holds the rules in it together, and places and dresses them |
| `title { ... }`         | A rule: one TextDraw, named `title`                                                               |
| `color: $gold;`         | A declaration: one property of the block it stands in                                             |

- Rules make TextDraws in the order they are written, the rules of a group where the group stands. That is the order of the document, which is draw order.
- A rule holds declarations and nothing else. Only a group holds rules, and groups nest, 32 deep at most.
- `@name`, a palette, the settings and a definition stand outside every block. In a palette stand the definitions of its colors, in the settings those of each setting, and nothing else.
- A declaration, a definition and `@name` are each on one line, from the first token to the end. Nothing runs over a line end: not a text, not a value, not parentheses.
- The semicolon is CSS's, and the printer always writes it. A line end ends a declaration as well, so a semicolon forgotten at the end of a line is no problem. Several declarations share a line when semicolons part them: `resume { text: "Resume"; }`.
- A comma between two values is allowed and means nothing: `position: 320, 200` is `position: 320 200`.
- The name of a rule is a word, or a text for a name that is no word: `"my row" { }`. A group may be given a name the same way, on the line of its `@group`. It is what the editor lists the group under, and the game never sees it.
- The `{` of a rule or of a group stands on the line of its name, or first on a line after it.

### Signs and separators

Arithmetic is written in parentheses, always. Outside them:

| Written        | Read as                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------ |
| `8 -4`         | Two values, 8 and -4. A sign belongs to the number, the variable or the parenthesis it touches   |
| `(8 - 4)`      | One value, 4                                                                                     |
| `8 - 4`        | Reported: `arithmetic-outside-parentheses`                                                       |
| `8-4`          | Reported the same way: a sign that touches the value before it cannot be told from a subtraction |
| `8(4)`         | Two values, with a `missing-separator` warning: values are parted by a blank or a comma          |
| `rgb(8, 4, 0)` | Reported: `unknown-function`. A sheet has no functions                                           |

## Values

A value written in a sheet is one of four kinds.

| Kind   | Written as                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------ |
| Number | A number with an optional sign, [arithmetic](#arithmetic) in parentheses, or a variable that holds one |
| Color  | A color token, a color name, or a variable that holds one                                              |
| Text   | A text, or a variable that holds one                                                                   |
| Word   | A word from the property's own set, or a variable that holds one                                       |

A word is checked where it is used: `red` is a color for `color` and a problem for `alignment`.

### Colors

A color is the one number the model holds, `0xRRGGBBAA`.

| Written         | Color                                                                               |
| --------------- | ----------------------------------------------------------------------------------- |
| `#RRGGBBAA`     | Digit for digit what Pawn writes after `0x`                                         |
| `#RRGGBB`       | The same with an alpha of `FF`                                                      |
| `#RGBA`, `#RGB` | Each digit doubled, as CSS reads them: `#F80` is `#FF8800FF`                        |
| `0xRRGGBBAA`    | As Pawn writes it, with all eight digits                                            |
| A color name    | One of the 148 names of CSS, each with an alpha of `FF`, such as `white` and `gold` |
| `transparent`   | `#00000000`                                                                         |
| `$gold`         | What the name holds                                                                 |
| `$gold 128`     | A color of a [palette](#palettes), with an alpha of its own from 0 to 255           |

A name is CSS's color, not the game's: `red` is `#FF0000FF`, where the red of `~r~` is `#B4191DFF`.

### What a property takes

Each property takes values of one of these kinds. They are the value kinds of [the properties](#properties).

| Takes      | Accepts                             | Holds                                                                                                                        |
| ---------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| float      | A number                            | The float32 nearest to it, which `toFloat32` of the model gives                                                              |
| number     | A number                            | The number as written. Whether the game can hold it is `validateTextDraw`'s                                                  |
| color      | A color                             | The color                                                                                                                    |
| text       | A text                              | The text                                                                                                                     |
| switch     | `true` or `false`                   | On or off                                                                                                                    |
| scope      | `global` or `player`                | `EScope.GLOBAL` or `EScope.PLAYER`                                                                                           |
| alignment  | `left`, `center` or `right`         | 1, 2 or 3                                                                                                                    |
| font       | A number that is 0, 1, 2, 3, 4 or 5 | The font                                                                                                                     |
| properties | A text                              | The [names of properties](#copies-of-a-prefab) in it, parted by commas or blanks                                             |
| parts      | A text                              | The ids of parts in it, parted by commas. A comma or a backslash in an id has a backslash before it, and an empty id is `\0` |
| kind       | A word and a number                 | [What a group is](#what-comes-ready-made) of what comes ready-made, and the version of the recipe it is made with            |
| settings   | A text and a value, any count       | What that is set to: the name of each setting, and what it is set to after it                                                |

- Every zero is held without a sign, as the model holds it.
- A number that is not finite, or that is too large for the float32 its field holds, is reported and sets nothing.
- Each value has one spelling. `1` is not `true`, `2` is not `center`, and a font has no name: SA-MP, open.mp and this project name fonts 0 to 3 three different ways, and the number is what all of them agree on. Each of these is reported with the spelling to use.

## Properties

A property's name is its field in the model, in lower case with hyphens. Twenty properties cover every field of `ITextDraw`. The name of the TextDraw is the name of its rule.

| Property                 | Takes         | Sets in `ITextDraw`              | Left out        |
| ------------------------ | ------------- | -------------------------------- | --------------- |
| `id`                     | One text      | `id`                             | [Derived](#ids) |
| `scope`                  | One scope     | `scope`                          | `global`        |
| `text`                   | One text      | `text`                           | `"_"`           |
| `position`               | Two floats    | `position.x`, `position.y`       | `0 0`           |
| `letter-size`            | Two floats    | `letterSize.x`, `letterSize.y`   | `0.48 1.12`     |
| `text-size`              | Two floats    | `textSize.x`, `textSize.y`       | `1280 1280`     |
| `alignment`              | One alignment | `alignment`                      | `left`          |
| `color`                  | One color     | `color`                          | `#E1E1E1FF`     |
| `use-box`                | One switch    | `useBox`                         | `false`         |
| `box-color`              | One color     | `boxColor`                       | `#80808080`     |
| `shadow`                 | One number    | `shadow`                         | `2`             |
| `outline`                | One number    | `outline`                        | `0`             |
| `background-color`       | One color     | `backgroundColor`                | `#000000FF`     |
| `font`                   | One font      | `font`                           | `1`             |
| `proportional`           | One switch    | `proportional`                   | `true`          |
| `selectable`             | One switch    | `selectable`                     | `false`         |
| `preview-model`          | One number    | `preview.model`                  | `0`             |
| `preview-rotation`       | Three floats  | `preview.rotation.x`, `.y`, `.z` | `0 0 0`         |
| `preview-zoom`           | One float     | `preview.zoom`                   | `1`             |
| `preview-vehicle-colors` | Two numbers   | `preview.vehicleColors`          | `-1 -1`         |

The defaults are read from `DEFAULT_TEXTDRAW`, not copied. The order of the table is the order of `ITextDraw`, which is the order the printer writes in. What a rule says as a part of a [copy of a prefab](#copies-of-a-prefab) has two properties more, and so has what it says as a part of something [ready-made](#what-comes-ready-made).

A group has one property of its own, and an [`id`](#ids) like a rule, which tells it from the other groups.

| Property | Takes                                    | Does                                                              | Left out |
| -------- | ---------------------------------------- | ----------------------------------------------------------------- | -------- |
| `origin` | Two numbers, each one a float32 can hold | Says where the group's `0 0` is, counted from the group around it | `0 0`    |

Every property of a rule except `position` can be written in a group too. The rules of the group share all of them but the `id`, and what the group says of itself as a copy of a prefab or as something ready-made.

### What each means, where a reader of CSS would guess wrong

| Property                 | What it is                                                                                                                                                                   |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`               | Where the TextDraw is anchored, not a corner: the left end of left aligned text, the middle of centered text, the right end of right aligned text                            |
| `text-size`              | Not a width and a height. What its two numbers mean depends on the alignment and the font: see [the three meanings](rendering/layout.md#the-three-meanings-of-the-text-size) |
| `letter-size`            | Two scales, not a font size                                                                                                                                                  |
| `background-color`       | `TextDrawBackgroundColor`: the color of the shadow and the outline, and what a model preview is drawn on. The fill of the box is `box-color`                                 |
| `preview-vehicle-colors` | Ids of the game's vehicle colors. They are numbers, not colors                                                                                                               |

### A value that cannot be read sets nothing

- A property takes the last value written for it in its block that could be read. With two numbers, each takes its own: `position: 320 4o` sets the x and leaves the y as it was.
- A value too few is reported, and the ones given are used. A value too many is reported and not read.
- A property that is written twice in one block is reported as a warning.
- A declaration whose property is not known, or that stands where its property cannot, sets nothing.

## Named values

```text
$gold: #F2C14E;
$pad: 8;

title {
  position: $pad 4;
  color: $gold;
}
```

- A definition is `$name: value;`, outside every block. It holds one value: a number, a color, a text or a word.
- The name stands wherever a value of its kind can, in parentheses too if it holds a number. Nothing is put into a text: `"$gold"` is five characters.
- A name is known in the whole sheet, above its definition and below it, so that moving a block never breaks one.
- A definition may itself use names, but only names defined above it, as they are at its line. There are no cycles.
- A name that is defined twice is reported as a warning, and the later definition counts. So does a second `@name`.

| What          | Does                                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Compiles to   | The value, put where the name stands                                                                                             |
| The printer   | Writes the value at each use. No definition is printed                                                                           |
| A canvas edit | Replaces the name by the new value where the edit is, and says so. The definition is never rewritten, and the other uses keep it |

## Palettes

```text
@palette "Los Santos" {
  $gold: #F2C14E;
  $ink: #10141F;
}

shop_title {
  text: "Weapon shop";
  color: $gold;
}

shop_back {
  use-box: true;
  box-color: $ink 224;
}
```

A palette is a named value the document remembers. A color of it is defined once, and what is written with its name goes on following it: `color: $gold;` sets the color, and says in the document that it is the gold of Los Santos. An editor can then change gold in one place, whatever uses it.

- `@palette`, a name, and in its braces a line `$name: color;` for each color. Each holds a color: a number, a text or a word that is no color name is an `invalid-value`.
- The name of a palette is a word or a text, and can be anything. That of a color is letters, digits and `_`, and 31 characters at most.
- No two colors of a palette are called the same, in capitals or not. A second one is reported as a warning, and the later definition counts.
- A color of a palette takes a second value where it is used, the alpha of its own, as the game counts it: a whole number from 0 to 255, or anything that comes to one. `$ink 224` is `#10141FE0`, and follows ink all the same. No other color takes one. When that alpha cannot be read, neither is the color.
- A name is known in the whole sheet, as that of any named value, and to a definition once it stands above it.
- A color of a palette can take its value from a name that stands above it, as `$title: $gold;` does. It is a color of its own all the same: typed over in the text, gold takes it along, and an editor that changes gold leaves it what it was.
- `$gold: #F2C14E;` outside every palette is what it always was: a name in the text alone, which the document knows nothing of. It is meant before a color of a palette that is called so as well.
- A definition outside every palette that names a color of one, as `$title: $gold;`, is that color. What uses `$title` follows gold.
- What a group shares follows too: `@group panel { color: $gold; }`.
- A sheet has 64 palettes at most, and a palette 256 colors.

Where two palettes have a gold, `$gold` alone is an `ambiguous-variable` and sets nothing. The word of its palette in front tells the two apart: `$Shop.gold` and `$Los_Santos.gold`.

| The palette                                        | Its word                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------- |
| `Shop`                                             | `Shop`                                                                      |
| `Los Santos`                                       | `Los_Santos`: a `_` for whatever is no letter, digit or `_`, and no accents |
| `3rd`                                              | `_3rd`: a word starts with a letter or `_`                                  |
| One whose name has no letter of ASCII and no digit | `palette`                                                                   |
| The second whose name comes to the same word       | The word with `_2` behind it, the third with `_3`                           |

A palette that is not closed ends before the first line that is neither a definition, a comment nor blank, so what stands under it is read as ever while its `}` is being typed.

| What          | Does                                                                                                                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compiles to   | A palette of the document. A color that follows one is its number, with what it follows beside it                                                                                               |
| The printer   | Writes each palette whole, and what follows a color of one as its name: the short one wherever that is enough                                                                                   |
| A canvas edit | Writes the name of the color something follows, or its value once it follows none. A palette that is changed is [written where it stands](#changing-the-palettes), with the names that go by it |
| Ids           | None are written. A palette has the id its name gives, as [a TextDraw](#ids) has, and each of its colors that of its own name. An editor that knows others puts them in their place             |

## Settings of a prefab

A [prefab](#copies-of-a-prefab) can have things each copy of it has its own of: a color, a text or a number, such as how full a bar is. They are its settings. The text of a prefab has them in one block, and what takes one is written with its name.

```text
@settings {
  $name: "Pistol";
  $accent: $gold;
  $stock: 80 0 100;
}

card_name {
  text: $name;
}

card_price {
  text: "$1,200";
  color: $accent;
}
```

- `@settings` has no name: a prefab has them once. A second block is read as more of the first.
- A line is `$name: value;`. The value is a color, a text or a number, and that is what the setting is. A color can be one of a [palette](#palettes), and follows it, with an alpha of its own behind it if it has one.
- The name is the id of the setting: letters, digits and `_`, and 31 characters at most. Everything that takes the setting goes by it, and the copies in every project as well.
- What people call the setting comes of the id, as `$text_color` is Text color. Where it is called otherwise, that stands behind the value as a text: `$c2: #FFFFFFFF "Color of the lid";`.
- A number has the least and the most it can be behind it. They are what everything that takes it allows, and the editor writes them.
- A setting can take its value from a name that stands above it, and is a setting of its own all the same.
- `text`, `color`, `box-color` and `background-color` take one, and so does what something [ready-made](#what-comes-ready-made) is set to: `piece-settings: "full" $stock "color" $accent;`. Anywhere else, and in a sum, the name is the value and nothing more. So is it in a `text` that is the name of a sprite. With an alpha of its own behind it a color takes no setting, and follows the color of the palette alone.
- A setting is meant before a named value that is called so, and before a color of a palette, which is written with the word of its palette in front then: `$Shop.gold`.
- A named value outside the block that names one, as `$title: $accent;`, is that setting. What uses `$title` takes it. So does what has it from a group.
- The block that is not closed ends as [a palette](#palettes) does.

A document that is no prefab has no settings. An editor reads the block there as named values, and leaves it where it is.

| What          | Does                                                                                                                                                                                                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compiles to   | A setting of the document. What takes it has its value, with the setting it takes beside it                                                                                                                                                                          |
| The printer   | Writes the block behind the palettes, and what takes one as its name                                                                                                                                                                                                 |
| A canvas edit | Writes the name of the setting something takes, or its value once it takes none. A setting that is changed is written where it stands, a new one behind the one before it, and one that is gone goes with its line: what was written with its name is the value it had |

## Arithmetic

```text
$top: 150;
$row: 18;

third {
  position: 320 ($top + $row * 2);
}
```

- Arithmetic stands in parentheses, wherever a number can stand: `+`, `-`, `*`, `/`, signs, numbers, variables that hold numbers, and more parentheses, 32 deep at most.
- `*` and `/` come before `+` and `-`, and each pair is worked from left to right.
- It is computed in double precision, as JavaScript computes it, and brought to the field once, at the end. `5 / 2` is 2.5.
- A result that is not finite, such as a division by zero, is reported and sets nothing.

| What          | Does                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| Compiles to   | The number                                                                                                  |
| The printer   | Writes the number                                                                                           |
| A canvas edit | Replaces the parentheses by the new number, and says so. A value that did not change stays as it is written |

## Groups

```text
@group panel {
  origin: 200 140;
  shadow: 1;

  back {
    text-size: 240 0;
    use-box: true;
  }

  title {
    text: "Bank";
    position: 8 4;
  }
}
```

A group draws nothing. It does three things for the rules in it.

### It holds them together

A group of the sheet is a group of the document: what the editor moves, copies and locks as one, and lists under its name. A group in a group is one in the document too, 32 deep at most.

- A group that has no name is one with an empty name.
- A group with no TextDraw in it, at any depth, is none of the document. The sheet keeps it as it is written.
- The TextDraws of a group stand together in the order, as its rules do in the text.
- Which group a TextDraw is in is said by where its rule stands, and by nothing in the rule.

### It places them

The `origin` of a group is where its `0 0` is. The offset of a rule is the sum of the origins of the groups around it, the outermost first, in double precision. Outside every group it is `0 0`.

| Field                | In a group                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `position`           | The offset plus what is written, or plus `0 0` when nothing is                                                       |
| The x of `text-size` | The offset's x plus what is written, when a `text-size` is written for the rule and the game reads that x as a place |
| The y of `text-size` | What is written                                                                                                      |
| Every other field    | What is written                                                                                                      |

The sum is brought to the float32 once, after everything was added: under an origin of 200.5, a `position` of 9.8 is the float32 nearest to 210.3.

The game reads the x of the text size as a place on the canvas for text that is aligned to the left or to the right, and as a size for everything else. A group moves places and never sizes, because that is what moving a panel is.

| Font   | `left`                       | `center`           | `right`                      |
| ------ | ---------------------------- | ------------------ | ---------------------------- |
| 0 to 3 | A place: the offset is added | A size: as written | A place: the offset is added |
| 4      | A size: as written           | A size             | A size                       |
| 5      | A size: as written           | A size             | A size                       |

One example for each alignment, in a group whose origin is `200 140`:

| Written in the group                                     | The TextDraw has                   | What it means                                                                   |
| -------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------- |
| `position: 0 0; text-size: 240 12;`                      | Position 200 140, text size 440 12 | Lines wrap and the box ends 240 units right of the origin                       |
| `position: 120 0; text-size: 12 240; alignment: center;` | Position 320 140, text size 12 240 | Lines are 240 wide at most, around the position. Nothing but the position moved |
| `position: 240 0; text-size: 480 12; alignment: right;`  | Position 440 140, text size 680 12 | The click area is 480 - 240 = 240 wide and ends at the position                 |

Three things follow, and a reader has to know them.

- A `text-size` nobody wrote stays the default, `1280 1280`, wherever the rule stands. Writing `text-size: 1280 1280` in a group is not the same as leaving it out: under an origin of 200 it is 1480.
- Changing the alignment or the font of a rule in a group can change what its `text-size` means, as it does in the game.
- Keep an origin on whole or half units. Any decimal can be written, but a place dragged on the canvas is then written back as whatever decimal lands on the right float32, which can be a long one.

### It dresses them

Every declaration in a group other than `origin` is shared: each rule in the group has it, unless the rule writes its own or a group nearer to the rule does. It does not matter where in the group the declaration stands.

A rule takes each property from the first of these that has it:

1. The rule's own block.
2. The group right around it, then the group around that, and so on outward.
3. `DEFAULT_TEXTDRAW`.

`position` belongs to one TextDraw and cannot be shared, and the `id` of a group is the group's own.

| What          | Does                                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compiles to   | A group of the document, a sum for the places, and a copy for the shared declarations                                                                                     |
| The printer   | Writes the group with its name, and in it plain rules with the sums and the copies. No origin and no shared declaration is printed                                        |
| A canvas edit | Changes the rule of the TextDraw that was edited. An origin and a shared declaration are never rewritten: a rule that leaves the look of its group gets a line of its own |

## Copies of a prefab

A prefab is something the user of an editor saved, to put it on many screens. A copy of one is a group, and is written whole, as any group is: the prefab is not needed to read it. A few lines at the top of its blocks say what it follows. The editor writes them, and nobody has to.

```text
@group Buy {
  prefab: "Button" "p4k9x2m7qa";
  prefab-version: 1798629482123;
  prefab-place: 200 140;

  buy_back {
    part: "back";
    position: 200 140;
    text-size: 280 0;
    use-box: true;
  }

  buy_label {
    part: "label";
    own: "text, color";
    text: "Buy";
    position: 208 142;
    color: gold;
  }
}
```

What the group says:

| Property          | Takes      | Is                                                                                             | Left out                 |
| ----------------- | ---------- | ---------------------------------------------------------------------------------------------- | ------------------------ |
| `prefab`          | Two texts  | What the prefab was called, and its id. A group that writes no id is a copy of nothing         | The group is a plain one |
| `prefab-version`  | One number | The version of the prefab the copy is as: when it was made, in milliseconds since 1970         | `0`                      |
| `prefab-place`    | Two floats | Where the corner of the prefab is on this screen                                               | `0 0`                    |
| `prefab-scale`    | Two floats | How many times as large as the prefab the copy is                                              | `1 1`                    |
| `prefab-without`  | Parts      | The parts of the prefab that were taken out of the copy                                        | None                     |
| `prefab-arranged` | One switch | Whether what is in the copy was put in another order than the prefab has, or into other groups | `false`                  |
| `prefab-settings` | Settings   | What the copy was given for the [settings](#settings-of-a-prefab) of the prefab                | Each is as in the prefab |

What the rules and the groups in it say:

| Property | Takes      | Is                                                                                                               | Left out                |
| -------- | ---------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `part`   | One text   | Which part of the prefab the rule or the group is: the id it has there                                           | It is a part of nothing |
| `own`    | Properties | What of the rule does not follow the prefab: any property of a rule but `id`, `part` and `own`. A group has none | Everything follows      |

- Each of these is of its own block. No rule has one from a group around it.
- A part is a part of the nearest copy around it. Outside every copy a `part` says nothing, and so does one that a rule or a group above it in the same copy has.
- A group that says it is a copy and has no part in it is a plain group of the document.
- What a copy was given is written as the id of each setting and its value behind it: `prefab-settings: "accent" #E5484DFF "name" "Rifle" "stock" 10;`. A color can be one of a [palette](#palettes), with an alpha of its own behind it or without. The parts have the values by themselves, and nothing here knows which setting is for what: the editor does, and lays the copy out with them once one is typed over. One the prefab has no setting for stays there and does nothing, until the prefab has it again.
- A number does not say of itself that it is a color. The printer is told by whoever knows the prefab, and writes a color for a number over 65535 where nobody does. Both are read as the same.
- When a rule is changed on the canvas, what was changed is added to its `own` in the same step.
- A version only says which of two is the later one. The same prefab can be in another version in another browser, or after it was changed and changed back, so the editor says that a prefab was changed since only where the copy would change with it.

## What comes ready-made

An editor can come with things that take several TextDraws to draw, such as a rectangle with round corners. One of them is a group too, and is written whole: its TextDraws are all there, and all the game needs. A few lines at the top say what they are laid out from, for the editor to lay them out anew when one of those changes. The editor writes them, and nobody has to.

```text
@group "Buy button" {
  piece: button 1;
  piece-place: 200 140 80 24;
  piece-screen: 1920 1080;
  piece-settings: "text" "Buy" "text-color" #FFFFFFFF "color" #2F7DEBFF "corner" 0;

  button_fill {
    part: "button_fill";
    text: "LD_SPAC:white";
    position: 200 140;
    text-size: 80 24;
    color: #2F7DEBFF;
    font: 4;
  }

  button_label {
    part: "button_label";
    own: "outline";
    text: "Buy";
    position: 240 145.875;
    outline: 1;
  }
}
```

What the group says:

| Property         | Takes       | Is                                                                                                                              | Left out                  |
| ---------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `piece`          | A kind      | What it is, `panel`, `button`, `frame`, `gradient`, `bar`, `radial` or `window`, and the version of the recipe that lays it out | The group is a plain one  |
| `piece-place`    | Four floats | Where its frame starts, and how wide and high it is                                                                             | The group is a plain one  |
| `piece-screen`   | Two numbers | The screen it is made for, in pixels: its corners are round there                                                               | The group is a plain one  |
| `piece-settings` | Settings    | What it is set to. The names and what each takes are those of `PIECE_SETTINGS` of the model                                     | Each is what it starts as |
| `piece-without`  | Parts       | The parts that were taken out of it                                                                                             | None                      |
| `piece-arranged` | One switch  | Whether what is in it was put in another order than it comes in, or into other groups                                           | `false`                   |

Each rule says with `part` which part it is, and with `own` what of it was changed by hand, as in a [copy of a prefab](#copies-of-a-prefab). What a rule does not say there is worked out from what the group says, and nothing else is.

- This package reads and writes these lines, and lays nothing out. What a sheet says of a group and what its rules say are each read as they are written, whether or not they go together. The editor brings them together once either is changed. Of what comes in with a text, as with the answer of an AI chat, it takes the rules at their word.
- A setting that the kind does not have is read and says nothing. One that nothing has is reported, and so is a value the setting does not take. Neither sets anything.
- The text of a setting is written as a text, a color as a color, and one of a few words as a text, such as `"direction" "up"`. The word alone is read too.
- A color can be one of a [palette](#palettes), and follows it, as anywhere else: `"color" $gold "corner" 6`, or `"color" $gold 128 "corner" 6` with an alpha of its own. The parts that have the color say so by themselves.
- A group that says it is a copy of a prefab is that, whatever else it says.
- A group that says what it is and has none of its parts in it is that in name only: this package lays nothing out. Whoever takes in a text from elsewhere has `unfoldSheet` of `@satd/link` write its parts first, before anything else that stands in the group, so a panel or a button can come in as the lines that say what it is, which is how a link holds one and how an AI chat writes one best. Its parts are called after the group then, `buy_fill` and `buy_label` in one that is called `buy`, or as `piece-names: "shop_*";` says, where the `*` stands for the part. That line is none of the language, and is gone once they are there. In a group with an [origin](#groups) its `piece-place` counts from there, as the places of all in it do, and is written as its place on the screen once it is laid out.

## Ids

The model tells TextDraws apart by an id the game never sees, and groups by one of their own. What is said of a rule here holds for a group as well, among the groups: a group named `card` below another one has the id `card#2`, and a group can have the id of a TextDraw.

- A rule without `id` has the id its name gives: the name itself, or `name#2`, `name#3` and so on, the first that no TextDraw above it has.
- An `id` that a TextDraw above already has is reported, and the rule takes the id its name gives.

So the ids of a document that was parsed are always different, whatever was typed. `toDerivedId` is the rule as a function, so that an editor can give a new TextDraw the id its name gives, which is one that never has to be written.

## Problems

`parseSheet` always returns a document and a list of problems, in the order of their offsets. A problem is:

| Field      | Holds                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| `code`     | One of the codes below                                                                 |
| `severity` | `ESeverity` of the model: an error or a warning                                        |
| `message`  | What is wrong and what was done about it, in plain words                               |
| `offset`   | Where it starts in the text                                                            |
| `line`     | The line it starts on                                                                  |
| `column`   | The column it starts at                                                                |
| `length`   | How long it is, which is at least 1: a problem always lies on something that was typed |

An error means that something that was written was left out, or read another way than written. A warning means that everything was read.

The language reports the text and nothing else. A shadow of 300, a text of 900 bytes, an odd tilde or a sprite without a colon are read without a word, and are `validateTextDraw`'s to report.

### Codes

| Code                             | Severity | When                                                                                                           | What the parser does                                                                                                          |
| -------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `unexpected-character`           | Error    | Characters that start no token, such as `!` or `=`. A run of them is one problem                               | Skips them                                                                                                                    |
| `unterminated-text`              | Error    | A text with no closing quote on its line                                                                       | Uses the text up to the end of the line                                                                                       |
| `unterminated-comment`           | Error    | A `/*` that nothing closes                                                                                     | Ends the comment with its line                                                                                                |
| `invalid-escape`                 | Error    | A backslash before anything but `"`, `\`, `n`, `r`, `t` and `u{...}`                                           | Keeps the backslash as a backslash                                                                                            |
| `invalid-number`                 | Error    | `12px`, `50%`, `1e5`, `1.2.3`                                                                                  | The value sets nothing                                                                                                        |
| `invalid-color`                  | Error    | `#12345`, `0xFF0000`                                                                                           | The value sets nothing                                                                                                        |
| `invalid-text`                   | Error    | A text between single quotes                                                                                   | The value sets nothing                                                                                                        |
| `invalid-statement`              | Error    | A line that starts no statement                                                                                | Skips the line                                                                                                                |
| `invalid-name`                   | Error    | What stands before a `{` is not one word or one text. A color of a palette or a setting whose name is too long or has a `.` | Makes the rule all the same, named by what stands there. A group or a palette is read with no name, and the color is not read |
| `expected-colon`                 | Error    | A property or a variable with no `:` after it                                                                  | Skips the line                                                                                                                |
| `expected-value`                 | Error    | No value where one must stand: after a colon, after `@name`, beside a comma, or where a second colon stands    | Goes on with what is there                                                                                                    |
| `expected-block`                 | Error    | A `@group`, a `@palette` or a `@settings` with no `{`                                                         | Skips the line                                                                                                                |
| `unclosed-block`                 | Error    | A `}` is missing                                                                                               | Closes the block where the next one starts                                                                                    |
| `unexpected-close`               | Error    | A `}` that closes nothing                                                                                      | Skips it                                                                                                                      |
| `missing-semicolon`              | Warning  | A second declaration starts on the same line with no `;` before it                                             | Reads both                                                                                                                    |
| `unknown-at-rule`                | Error    | `@media`, `@import`, `@gruop`, an `@name` with a block                                                         | Reads one with a block as a group, and skips any other                                                                        |
| `misplaced-statement`            | Error    | A declaration outside every block. A definition, `@name`, a palette or the settings inside one                 | Skips the line, or the block                                                                                                  |
| `too-deep`                       | Error    | Groups or parentheses more than 32 deep                                                                        | Reads the group as one that gives nothing, or no value                                                                        |
| `too-many`                       | Error    | A palette after the 64th. A color of one after the 256th                                                       | Reads none beyond that                                                                                                        |
| `unknown-property`               | Error    | `colour`, `width`, `letterSize`                                                                                | The declaration sets nothing                                                                                                  |
| `misplaced-property`             | Error    | `origin` in a rule. `position` in a group                                                                      | The declaration sets nothing                                                                                                  |
| `duplicate-property`             | Warning  | A property twice in one block                                                                                  | The later one counts                                                                                                          |
| `unknown-variable`               | Error    | A `$name` that has no value: nothing defines it, or what defines it could not be read                          | The value sets nothing                                                                                                        |
| `ambiguous-variable`             | Error    | A `$name` that is a color in more than one palette                                                             | The value sets nothing                                                                                                        |
| `duplicate-definition`           | Warning  | A second `$name:` of one name, in one palette, among the settings or outside all, or a second `@name`          | The later one counts                                                                                                          |
| `duplicate-id`                   | Error    | An `id` that a TextDraw above has                                                                              | The rule takes the id its name gives                                                                                          |
| `unknown-function`               | Error    | `rgb(...)`, `calc(...)`, `var(...)`                                                                            | The value sets nothing                                                                                                        |
| `wrong-value-count`              | Error    | `position: 320`, `shadow: 1 2`, `color: red 128`                                                               | Uses the values there are, and reads none too many                                                                            |
| `invalid-value`                  | Error    | A value of the wrong kind, an unknown word or color name, a font that is none of the six                       | The value sets nothing                                                                                                        |
| `non-finite-number`              | Error    | `(1 / 0)`, a number too large for its field                                                                    | The value sets nothing                                                                                                        |
| `arithmetic-outside-parentheses` | Error    | `position: 8 + 4 2`                                                                                            | The declaration sets nothing                                                                                                  |
| `invalid-expression`             | Error    | `(1 + )`, `(2 * red)`, a parenthesis that is not closed or closes nothing                                      | The value sets nothing                                                                                                        |
| `missing-separator`              | Warning  | Two values that touch, as in `8(4)`                                                                            | Reads both                                                                                                                    |
| `incomplete-piece`               | Error    | A group with no TextDraw in it that says some of `piece`, `piece-place` and `piece-screen`, and not all three | Draws nothing of it                                                                                                           |
| `partless-piece`                 | Error    | A group with no TextDraw in it that says all three: it was typed, where its parts are only written as a text is taken in| Draws nothing of it                                                                                                           |

### Messages that teach

A name that is not known gets the name that was meant, when one is near. Three tables turn the habits of CSS and of Pawn into the right spelling.

| Written                                                                    | The message points to                                               |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `width`, `height`                                                          | `text-size`                                                         |
| `left`, `top`, `x`, `y`                                                    | `position`                                                          |
| `font-size`                                                                | `letter-size`                                                       |
| `font-family`                                                              | `font`                                                              |
| `background`, `box`                                                        | `use-box` and `box-color`                                           |
| `text-shadow`                                                              | `shadow` and `background-color`                                     |
| `text-align`, `align`                                                      | `alignment`                                                         |
| `content`                                                                  | `text`                                                              |
| `opacity`                                                                  | The last two digits of a color                                      |
| `z-index`                                                                  | The order of the rules                                              |
| `padding`, `margin`, `border`                                              | Nothing: the game has none                                          |
| `letterSize`, `TextDrawLetterSize`, `PlayerTextDrawSetShadow`, `boxColour` | The property that native sets: `letter-size`, `shadow`, `box-color` |
| `rgb(...)`, `rgba(...)`, `hsl(...)`                                        | `#RRGGBBAA`                                                         |
| `calc(...)`                                                                | The parentheses alone                                               |
| `var(--x)`                                                                 | `$x`                                                                |
| `@media`, `@import`, `@mixin`, `@include`, `:root`                         | What a sheet has in their place, or that it has nothing             |
| `--gold: #fff;`                                                            | `$gold: #fff;`, outside every block                                 |
| `'text'`                                                                   | `"text"`                                                            |
| `1`, `0` for a switch                                                      | `true`, `false`                                                     |
| `1`, `2`, `3` for an alignment                                             | `left`, `center`, `right`                                           |
| A word for a font                                                          | Its number                                                          |

Any other unknown property, word, color name or variable that is within two changed letters of a known one gets "Did you mean". The `$` of a variable is no letter of its name: `$w` is not taken for `$x`. A sheet looks for the name that was meant for the first hundred variables that nothing defines, each measured against every name it defines, and tells the ones after them plainly.

### How it recovers

1. The lexer never stops. A text ends with its line, a comment that nothing closes ends with its line, and characters that start nothing are skipped.
2. A value that cannot be read sets nothing, and the other values of its line are used.
3. A declaration ends with its line, so a typo never reaches the next line.
4. A rule always makes its TextDraw, even when every line in it has a problem and even when its name cannot be read. So a value that cannot be read never changes how many TextDraws there are, their order or their ids. What can change them is what moves the end of a block, of a text or of a comment: a brace, a quote, a `/*`.
5. Rules do not nest. Inside a rule, the start of another block can only mean a missing `}`: the rule is closed there and reported once.
6. The end of the text closes whatever is open. A `}` too many is skipped.
7. A group that is still open at the end of the text is read a second time with indentation as a witness: it ends before the first rule or group that starts no further right than its own `@group`. So while the `}` of a group is being typed, the rules below it do not move and do not take its look. Text whose groups are all closed is never read by indentation, and a `}` that is there closes the innermost block that is open, wherever it stands.
8. A named value whose definition has a problem is reported there, and again at each place that uses it.
9. A palette that is not closed ends before the first line that is none of its colors, and a line of a closed one that is none is skipped. So it is with the settings of a prefab.
10. An at-word that is none of the three and has a block is read as a group, so that a mistyped `@group` does not lose its rules. So is an `@name` that is given a block, which it does not take.

### Three broken sheets

A misspelled property, a color too short, a missing semicolon:

```text
title {
  text: "Bank of San Andreas";
  position: 320 120;
  aligment: center;
  color: #F2AA4;
  outline: 1
  shadow: 0;
}

hint {
  text: "Press ~k~~PED_SPRINT~";
  position: 320 300;
}
```

| Line and column | Length | Code               | Message                                                                           |
| --------------- | ------ | ------------------ | --------------------------------------------------------------------------------- |
| 4:3             | 8      | `unknown-property` | There is no property "aligment". Did you mean "alignment"?                        |
| 5:10            | 6      | `invalid-color`    | "#F2AA4" is not a color. A color has 3, 4, 6 or 8 hexadecimal digits after the #. |

The line without a semicolon is no problem. The document has both TextDraws: `title` with its text, at 320 120, with an outline of 1 and a shadow of 0, left aligned and in the default color, and `hint` whole.

A quote and a brace forgotten:

```text
title {
  text: "Bank;
  position: 320 120;

body {
  text: "Balance: ~g~$1,500";
  position: 208 170;
}
```

| Line and column | Length | Code                | Message                                                                            |
| --------------- | ------ | ------------------- | ---------------------------------------------------------------------------------- |
| 1:7             | 1      | `unclosed-block`    | "title" is not closed. It was taken to end before "body", on line 5.               |
| 2:9             | 6      | `unterminated-text` | This text has no closing quote on its line. It was read up to the end of the line. |

The document has both: `title` with the text `Bank;`, which is what was typed so far, at 320 120, and `body` whole.

A group with six things wrong, and its `}` missing:

```text
$gap: 12;

@group menu {
  origin: 320 150
  letter-size: 0.3 (1.2 / 0);
  position: 4 4;

  resume { text: "Resume"; }
  options { text: "Options"; colour: red; position: 0 $gapp; }
  quit { text: "Quit" alignment: 2; }

footer {
  text: "satd.ouss.es";
  position: 10 430;
}
```

| Line and column | Length | Code                 | Message                                                                                                                 |
| --------------- | ------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 3:13            | 1      | `unclosed-block`     | The group "menu" is not closed. It was taken to end before "footer", on line 12, which starts no further right than it. |
| 5:20            | 9      | `non-finite-number`  | (1.2 / 0) does not give a number.                                                                                       |
| 6:3             | 8      | `misplaced-property` | A group has no position. Its origin says where it is.                                                                   |
| 9:30            | 6      | `unknown-property`   | There is no property "colour". It is written "color".                                                                   |
| 9:55            | 5      | `unknown-variable`   | Nothing defines $gapp. Did you mean $gap?                                                                               |
| 10:23           | 9      | `missing-semicolon`  | A ; is missing before "alignment".                                                                                      |
| 10:34           | 1      | `invalid-value`      | alignment takes left, center or right. 2 is written center.                                                             |

The document has four TextDraws. The three rows are at 320 150, with a letter size of 0.3 by 1.12: the x was read, and the y was left as it was. `footer` is at 10 430, outside the group, where it was before the brace went missing.

## The canonical form

`printSheet(document)` gives one text for one document. It has no options and reads nothing but the document.

1. If the name of the document is not `""`: `@name "...";`, then a blank line. Then each palette, in the order of the document: `@palette`, its name and `{`, a line for each of its colors, and `}`, with a blank line after it. Then the settings, if there are any: `@settings {`, a line for each, and `}`, with a blank line after it.
2. One rule for each TextDraw, in the order of the document, with one blank line between rules. No named value but those of the palettes and the settings, no arithmetic, no comment. What is in a group of the document stands in `@group name {` and `}`, indented by two spaces for each group around it, with a blank line before and after the group. A group with no name is `@group {`. No origin is written, and nothing a group shares.
3. A rule is its name, a space and `{`, then its declarations, then `}`, each on a line of its own. A TextDraw with nothing to declare is `name {` and `}`.
4. The name is written as it is when it is a word, and as a text otherwise. So is that of a palette.
5. A declaration is indented by two spaces and written `property: value;`, with one space between values and no comma.
6. Only what differs from `DEFAULT_TEXTDRAW` is written, in the order of [the properties](#properties). A property with two or three numbers is written whole when any of them differs.
7. `id` is written only when it is not the id [the name gives](#ids), and is the first line of its block. What a [copy of a prefab](#copies-of-a-prefab) says comes next, a `part` before an `own`, and the version and the place of a copy always. What is [ready-made](#what-comes-ready-made) says what it is, its place, its screen and all of its settings always. A blank line follows what a group says of itself.
8. A float is written by `formatFloat32` of the model: the shortest decimal that reads back as the same float32, with no exponent.
9. A number is written as the shortest decimal that reads back as the same number, in full, with no exponent. Every zero is written `0`.
10. A color is `#` and eight hexadecimal digits in upper case. One that follows a color of a palette is the name of that, with the word of its palette where another has the name too, and the alpha of its own behind it, if it has one. It is written also where it is the default. So is a value that takes a setting, as the name of that. A switch is `true` or `false`, an alignment `left`, `center` or `right`, a scope `global` or `player`, and a font its digit.
11. A text is written between double quotes. `"` and `\` get a backslash, and U+000A, U+000D and U+0009 are `\n`, `\r` and `\t`. The characters from U+0020 to U+007E and from U+00A1 to U+00FF, without U+00AD, are written as they are, which covers every letter the game's fonts have. Everything else is `\u{...}` in upper case with no zero in front: one escape for a code point, and one for half a surrogate pair that has no partner.
12. Lines end in LF, and the text ends with one. A document with no name, no palette, no setting and no TextDraw is the empty text.

The list of characters that are written as they are is fixed here and taken from no table of Unicode, so every engine prints the same bytes, and nothing invisible is ever in a printed sheet.

### Why parsing the print gives the same document

- The printed text uses the plain part of the language only, so it parses with no problem, one rule for one TextDraw in the same order, in the same groups. A printed group has no origin and shares nothing, so every offset is `0 0` and a rule has what it says.
- A field that is not written equals the default, and a rule that leaves it out has the default.
- A field that is written reads back as itself. `formatFloat32` and `toFloat32` are each other's inverse on a float32. The decimal of a number reads back as that number. Eight digits are the color. The words are one to one with what they stand for. Every escape names one code point or one code unit, and reads back as it.
- The id is left out only when it is what the name gives, and the printer works that out over the ids above as the parser will, for the TextDraws and for the groups.
- What is in a group stands together in every document the model accepts, so one block holds it.
- No two colors of a palette are called the same in such a document, and no two palettes have one word, so what a color follows has a name that is its alone.

So for every document that `parseDocument` of the model accepts, `parseSheet(printSheet(document))` has no problem and gives that document back, field for field, with each palette and each of its colors under the id its name gives. `nameSheetPalettes` gives any document those ids. A zero is no exception: the model holds none with a sign, in a float, a whole number or a color. It reads `-0` from JSON as `0`, which is what a sheet writes and reads too.

`printSheet` of what a sheet parses to is the plain form of that sheet: two sheets describe the same screen exactly when their plain forms are the same text.

The printer never throws. A document the model would not accept, with a number that is not finite, a color that is no whole number of 32 bits or a font that is none of the six, is printed with that number as it is, and reading it back reports it.

## Writing a change back

`editSheet(source, edits)` takes the text as it stands and what was done on the canvas, in the order it was done, and gives the new text. It is how the text and the canvas stay one thing.

| Edit                           | Asks for                                                              |
| ------------------------------ | --------------------------------------------------------------------- |
| `set`, an id and some fields   | Those fields of that TextDraw, and no other, to have the given values |
| `add`, a TextDraw and an index | That TextDraw at that place in the order                              |
| `remove`, an id                | That TextDraw gone                                                    |
| `rename`, an id and a name     | That TextDraw under another name, with the same id                    |
| `move`, an id and an index     | That TextDraw at another place in the order, in a group or in none    |
| `group`, a name, an id and ids | Those TextDraws and groups held together in a new group               |
| `ungroup`, the id of a group   | That group taken apart, with what is in it where it is                |
| `rename-group`, an id, a name  | That group under another name, with the same id                       |

| `palettes`, some palettes | Those palettes in place of the ones the text has, and what follows a color of one to have what that is then |

### What it promises

1. Parsing the new text gives the document that was parsed from the old text with exactly that change, and nothing else changed in it. A float is compared as the float32 it is held as, and a palette by its name, as no text says an id.
2. Whatever the list of changes does not cover is the old text, byte for byte: comments, order, spacing, names, named values, groups.
3. Whatever was changed beyond what the edit names is listed in the result.

It checks the first promise itself, by parsing what it wrote. An edit that names a TextDraw or a group the text does not have, an id that is taken, a group that would hold nothing or stand too deep, an index out of the order, palettes or a value a sheet cannot hold, is refused with an error, and nothing is written.

### What it gives back

| Field       | Holds                                                                                                          |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| `source`    | The new text                                                                                                   |
| `changes`   | What to replace in the old text to get the new one: a start, an end and a text each, in order, no two touching |
| `sheet`     | The new text parsed: its document, its problems and its outline, so that nobody parses it twice                |
| `effects`   | What was changed beyond what the edits name, each with the id of its TextDraw or its group, and the property   |
| `reprinted` | Whether the last resort was taken                                                                              |

| Effect     | When                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `detached` | A named value or arithmetic was replaced by the value itself, so that the place no longer follows the name. A color of a palette and a setting are none of these: it was let go of |
| `adjusted` | A declaration was added or rewritten that no edit named, to keep a TextDraw as it was: an `id`, a place, a look its group gave it                                   |

### Setting a field

A field is written into the rule of its own TextDraw, and nowhere else.

| The rule                              | What is done                                                                                               |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Already gives the TextDraw that value | Nothing, however the value is written                                                                      |
| Has a declaration of the property     | The values that changed are replaced in the last one, and only those: a drag across rewrites one number    |
| Has one that could not be read whole  | Its values are replaced by the new ones, which mends the line. No second line is added beside a broken one |
| Has none                              | A declaration is added after the last one of the rule, with its indentation                                |

- A value is written as the printer writes it. A color that replaces a `0x` color stays a `0x` color, and one that follows a color of a palette is its name, with the alpha of its own behind it.
- A color that is given another number follows nothing from then on. One with the red, green and blue of the color it follows goes on following it, with an alpha of its own.
- A rule on one line gets its new declaration on that line: `debt { text: "Debt"; }` becomes `debt { text: "Debt"; color: #EF476FFF; }`.
- A new declaration is written where it is read, whatever else its rule holds. It goes right behind the last declaration when something else follows that one on its line. In a rule on one line whose only line could not be read, a semicolon ends that line first: `a { text "x" }` becomes `a { text "x"; shadow: 1; }`.
- A line the user wrote is never removed for a TextDraw that still exists. A field set back to its default says the default.
- In a group, a place is written counted from the group, as the shortest decimal that lands on the float32 that was asked for. Under an offset of 200.5, the float32 nearest to 210.3 is written `9.8`.
- When the alignment or the font of a rule in a group changes what its `text-size` means, the x is rewritten so that the TextDraw keeps the text size it has, and that is listed as `adjusted`.

### A line the write-back added itself

`editSheet` takes a third thing when the editor has it: the text as the user last typed it. A declaration that the rule of a TextDraw has, and that the rule of the TextDraw of the same id does not have in the typed text, is one that an earlier edit added. When an edit sets its field, it is removed again if the TextDraw has the value without it, which is when the value is back to the default or to what its group shares.

So turning a box on and then off on the canvas leaves the text as it was typed, while a `use-box: false;` that the user wrote stays. Without the typed text, nothing is ever removed.

One thing stays behind in a rule on one line: the semicolon its last declaration was given, or the blank between the braces of a rule that was empty. `a { shadow: 1 }` comes back as `a { shadow: 1; }`, and `a {}` as `a { }`.

### Adding, removing, renaming and moving

| Edit   | What is done to the text                                                                                                                       |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Add    | A rule is written between its two neighbors in the order, after a blank line, with the indentation of the place and the line ends of the sheet |
| Remove | The lines of the rule go, with the comment lines right above it and one of the blank lines around it                                           |
| Rename | The name is replaced. When the id came from the old name, an `id` line is added so that the id stays, and that is listed as `adjusted`         |
| Move   | The rule is cut with the comment lines right above it and put between its new neighbors                                                        |

- A rule that is added or moved goes into the group its edit names. Without one, it becomes a member of the deepest group that holds both of its neighbors, and next to the edge of a group, or at either end of the document, it is written outside.
- When the last rule of a group is removed, the group goes too, with whatever else is in it: the document has it no longer. When the last rule is moved out of it, its comments stay. A group that never had a rule is left as it was typed.
- Its block then says whatever its place does not give it, a default included: in a group that shares `outline: 1`, a new TextDraw with no outline gets `outline: 0;`. For a rule that is moved, those lines are listed as `adjusted`.
- When an edit changes the id a name gives to another rule, that rule gets an `id` line and keeps its id. So does a rule whose `id` was refused, because a TextDraw above had it, and would start to count. Both are listed as `adjusted` too.

### Groups on the canvas

What is grouped, taken apart or put into another group on the canvas is written into the text with as little of it changed as that takes.

| Edit                                                      | What is done to the text                                                                                                                                                                                  |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Group                                                     | `@group name {` is written above the first of the rules, with the comment lines right above that one, and `}` under the last. What is between the two goes one step to the right                          |
| Ungroup                                                   | The `@group`, its name, its declarations and its braces go, and what is in it goes one step to the left. A comment on one of those lines stays, on a line of its own                                      |
| Rename a group                                            | The name is replaced. When the id came from the old name, an `id` line is added so that the id stays, and that is listed as `adjusted`                                                                    |
| Move a group                                              | The whole block is cut with the comment lines right above it and put between its new neighbors                                                                                                            |
| Make, follow or leave a prefab, or set what is ready-made | The lines a [copy](#copies-of-a-prefab) or what is [ready-made](#what-comes-ready-made) says that in are written first in their blocks, brought to what they are to say, or taken out, whoever wrote them |

- Rules that stand apart are first moved together, right where the topmost of them stands, as a `move` does it. Everything else keeps its place, and so does every comment that stands between them.
- The new group has no origin and shares nothing, so no rule in it changes for its sake.
- A group goes into another one as it is written. Its origin and what it shares go on to work, and are not rewritten.
- A rule that leaves a group, or whose group is taken apart, says from then on what the group gave it: its place counted from what is around it now, and a line for each thing the group shared. Those lines are listed as `adjusted`.
- A named value, and `@name`, stand outside every block. One that stands among the rules that are grouped goes above the group.
- So does what stands among them outside every block and cannot be read, as it was typed: in the group a `}` too many would close it, and a line that was left behind such a `}` would be one the group shares.
- Of what is ready-made only the settings that are others are written, each where it stands, and one that was not there behind the last. The line is written whole only where something in it cannot be read.
- A rule that shares its line with something else gets a line of its own as it is grouped.

`title` and `debt` of the [sheet below](#shown-on-a-sheet), grouped as `Texts`:

```text
@group panel {
  origin: 200 140;

  @group Texts {
    title {
      text: "Bank";
      position: 8 4;      // inside the box
      color: $gold;
    }

    debt { text: "Debt: ~r~$200"; position: 8 38; }
  }
}
```

### Changing the palettes

The palettes are given as they are to be, those there are under the ids the text gives them. What is another of them is written in this order, and nothing else is touched.

1. A value or a name that changed is replaced where it stands. A color that is new is a line behind the one before it, and one that is gone goes with its line and the comment behind it. Colors in another order trade lines.
2. A palette that is new is written behind the one before it, or else under `@name`, or above everything where the document has no name there. One that is gone goes with its block.
3. A named value of the text moves into a palette, as it is written and with the comment behind it, when a color that is new there has its name and its value and everything that is written with it follows that color. Otherwise it stays, and the color is written with the word of its palette. So a line of the user's own never begins to follow something by itself.
4. What is written with a name that would mean something else then, or nothing, is written otherwise: `$gold` as `$amber` once it is called so, as `$Shop.gold` once another has a gold too, and as `#F2C14EFF` once it is gone. That goes for what a group shares as well, and for what is [ready-made](#what-comes-ready-made). A color of a palette that takes its value from such a name goes by the new one, and is written as its value where the name comes to another color or stands under it.
5. Then the rules are looked at, as for any edit. One that says already what it is to say is left as it is.

The palettes that stay keep their places in the text, whatever order they are given in. In the [sheet with a palette](#palettes) above, gold is called amber, and given another value:

```text
@palette "Los Santos" {
  $amber: #FF8800FF;
  $ink: #10141F;
}

shop_title {
  text: "Weapon shop";
  color: $amber;
}
```

`writeSheetPalettes` does all of that but the last, for an editor that writes many changes at a time.

### Changing the settings

`writeSheetSettingsBlock` brings the [settings](#settings-of-a-prefab) of a text to those of a document, in the same way and before the rules are looked at:

1. A setting is changed where it stands: its value as it is written, after `0x` where it was, and the whole of its line where its name or its limits are others. The lines stay where they are when the order is another, and what stands in them trades places.
2. One that is new goes in behind the one before it. The first brings the block with it, behind the last palette, or else under `@name`, or above everything. One that is gone goes with its line, and the last takes the block along.
3. What is written with the name of one that is gone is what it was: the name of the color it followed, or its value. So is what is written with a name that a new one takes now, and that was a named value or a color of a palette.
4. One that the document did not have before stays as it is written: nothing takes it yet, as while it is typed. But where it says just what a setting does that the text lacks, its name was typed over: the line has the id again, with what the setting is called then behind the value.

### The last resort

If the text that was written does not parse to the document that was asked for, the whole sheet is printed in canonical form, as one change, and `reprinted` says so. That keeps the first promise at the cost of the second.

It is there for text that is too broken to be edited in place, and for one corner: a place that is some 2^30 times nearer to zero than the offset of its group is, a billion times, such as 0.0000001 under an origin of 320. The sum is taken in double precision, which then has no number that lands on the place.

### Shown on a sheet

```text
$gold: #F2C14E;   // the title

@group panel {
  origin: 200 140;

  title {
    text: "Bank";
    position: 8 4;      // inside the box
    color: $gold;
  }

  debt { text: "Debt: ~r~$200"; position: 8 38; }
}
```

`title` is dragged 4 to the right, to 212 144. One number changes, and the comment stays:

```text
    position: 12 4;      // inside the box
```

`title` is given the color `#FFD166FF`. The name stays defined and the title no longer uses it, which the result lists as `detached`:

```text
    color: #FFD166FF;
```

`debt` is given an outline of 1. Its rule is on one line and stays on one:

```text
  debt { text: "Debt: ~r~$200"; position: 8 38; outline: 1; }
```

A TextDraw named `close`, with the id `close`, is added last in the document:

```text
}

close {
  text: "X";
  position: 428 142;
}
```

`debt` is removed, and its line goes. `title` is renamed to `heading`, and keeps its id:

```text
  heading {
    text: "Bank";
    position: 8 4;      // inside the box
    color: $gold;
    id: "title";
  }
```

## What the package gives an editor

| Export              | What it is                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `parseSheet`        | A text to its document, its problems and its outline                                                           |
| `printSheet`        | A document to its canonical text                                                                               |
| `editSheet`         | A text and edits to the new text                                                                               |
| `tokenizeSheet`     | A text to its tokens, comments included, for coloring                                                          |
| `toDerivedId`       | The id a name gives                                                                                            |
| `isPlaceTextSize`   | Whether the game reads the x of a text size as a place, for a font and an alignment                            |
| `findSheetValue`    | The value that decides one number of a property of a TextDraw, in its rule or in a group around it             |
| `applySheetChanges` | A text and changes to the new text, for an editor that keeps its own buffer                                    |
| `SHEET_PROPERTIES`  | Every property with what it takes, how many values, and whether a rule and a group can have it, for completion |
| `SHEET_KEYWORDS`    | The words each kind of value has                                                                               |
| `ESheetAtWord`      | The three at-words                                                                                             |
| `printSheetPalette` | A palette to the lines of its block                                                                            |
| `createSheetNamer`  | The palettes of a text to the names its colors are written with                                                |
| `printSheetSettings` | The settings of a prefab to the lines of their block                                                          |
| `nameSheetPalettes` | A document to the same one with its palettes under the ids their names give                                    |
| `COLOR_NAMES`       | The color names and their colors                                                                               |
| `SHEET_EXTENSION`   | `.tds`                                                                                                         |

The smaller pieces these are made of are exported too: the helpers that write a value, a name or a text, and the ones that read the statements of a sheet.

`writeSheetCopies` has the groups of a text say which prefab each is a copy of, and what each is that is ready-made, as those of a document do. What the colors of that follow goes by the ids the text gives, as `nameSheetPalettes` has them. Which part a rule is, and what of it is its own, are fields of a TextDraw, and `editSheet` sets them as it sets any other.

`writeSheetPalettes` brings the palettes of a text, and what goes by their names, to those of a document. Where a name was typed over by hand, `renameSheetColors` has what was written with the old one follow it. `insertSheetPalette` puts one more palette into a text, and `listSheetColors` lists the colors of one that stands in it.

`arrangeSheet` puts the rules and the groups of a text where a plan of them says, all at once, and touches nothing else. It is what `editSheet` uses, and what an editor that writes many changes at a time can use by itself.

The outline is what maps between the text and the TextDraws.

| In the outline | For each                    | Holds                                                                                                                                                                                                                                                                    |
| -------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `rules`        | TextDraw, in document order | Its id and name, where its rule, its name and its braces are, the group it stands in, its offset, and its declarations                                                                                                                                                   |
| `groups`       | Group, in text order        | Its id, its name, where it is, the group around it, its origin, what it says of the prefab it is a copy of or of what it is that is ready-made, its declarations, and which TextDraws stand in it at any depth. The id is nothing for a group the document does not have |
| `definitions`  | Named value of no palette   | Its name, where it and its value are, and what it holds                                                                                                                                                                                                                  |
| `palettes`     | Palette, in text order      | Its id, its name and its word, where it is, and its definitions, each as those above. The id is nothing for one too many                                                                                                                                                 |
| `name`         | The sheet                   | Where `@name` and its text are, when the sheet has one                                                                                                                                                                                                                   |

A declaration holds its property, where it and its name are, and its values. A value holds where it is, how it is written (a number, a color, a text, a word, a variable, arithmetic, or something that is none of them), what it set, which is nothing for a value that could not be read, and which color of a palette it follows, if it does. So a caret finds its TextDraw and its property, a field finds its token, and a hover can say which line of which group a value comes from.

## The six screens

Each parses with no problem, and `validateDocument` of the model has nothing to say about any of them.

### A. One line of centered text with an outline

```text
welcome {
  text: "Welcome to San Andreas";
  position: 320 200;
  alignment: center;
  outline: 1;
}
```

Without the `position` line it would sit at 0 0, cut in half by the edge of the screen.

### B. A panel: a box, a title and two lines of body text

```text
@name "Bank";

@group panel {
  origin: 200 140;

  // The box. Its text is left out, so it is "_", a blank: the box is all it draws.
  back {
    letter-size: 0.48 7;
    text-size: 240 0;
    use-box: true;
    box-color: #000000B4;
  }

  title {
    text: "Bank of San Andreas";
    position: 8 4;
    letter-size: 0.36 1.4;
    color: #F2C14E;
    font: 3;
  }

  @group body {
    origin: 8 26;
    letter-size: 0.25 1;
    shadow: 1;

    balance {
      text: "Balance: ~g~$1,500";
    }

    debt {
      text: "Debt: ~r~$200";
      position: 0 12;
    }
  }
}
```

`origin: 200 140` places the whole panel and `origin: 8 26` both lines of the body. `back` is left aligned text, so the x of its text size is a place: 240 from the origin, which is the game's 440. Moving the panel is two numbers, and the box keeps its width.

What it compiles to, as the printer writes it:

```text
@name "Bank";

@group panel {
  back {
    position: 200 140;
    letter-size: 0.48 7;
    text-size: 440 0;
    use-box: true;
    box-color: #000000B4;
  }

  title {
    text: "Bank of San Andreas";
    position: 208 144;
    letter-size: 0.36 1.4;
    color: #F2C14EFF;
    font: 3;
  }

  @group body {
    balance {
      text: "Balance: ~g~$1,500";
      position: 208 166;
      letter-size: 0.25 1;
      shadow: 1;
    }

    debt {
      text: "Debt: ~r~$200";
      position: 208 178;
      letter-size: 0.25 1;
      shadow: 1;
    }
  }
}
```

### C. A menu of five rows that differ only in their text and their y

```text
@group menu {
  origin: 320 150;
  letter-size: 0.3 1.2;
  alignment: center;
  outline: 1;
  font: 2;

  resume { text: "Resume"; }
  stats { text: "Statistics"; position: 0 18; }
  options { text: "Options"; position: 0 36; }
  credits { text: "Credits"; position: 0 54; }
  quit { text: "Quit"; position: 0 72; }
}
```

The rows are at 320 150, 320 168, 320 186, 320 204 and 320 222, each with the four shared values. Each row is a line of its own with a name of its own, which is the Pawn variable a click is compared with.

### D. A sprite and a model preview

```text
logo {
  text: "hud:radardisc";
  position: 40 300;
  text-size: 48 48;
  color: white;
  font: 4;
}

car {
  position: 100 280;
  text-size: 120 90;
  color: white;
  background-color: transparent;
  font: 5;
  preview-model: 411;
  preview-rotation: -16 0 -55;
  preview-zoom: 0.9;
  preview-vehicle-colors: 6 1;
}
```

### E. A per-player, selectable button

Its text holds a color token, a key token, a double quote, a backslash and the character `ñ`.

```text
sprint {
  scope: player;
  text: "~r~Sprint ~w~(~k~~PED_SPRINT~) \"El Niño\" C:\\";
  position: 320 380;
  text-size: 16 220;
  alignment: center;
  use-box: true;
  box-color: #00000096;
  selectable: true;
}
```

The text it holds is `~r~Sprint ~w~(~k~~PED_SPRINT~) "El Niño" C:\`. Only the quote and the backslash are escaped. The text is centered, so `text-size: 16 220` is a click area 16 high and 220 wide: the game's rule, not the language's.

### F. Screen B in a second set of colors, each named once

```text
@name "Bank";

$panel: #1D3557E6;
$title: #F1FAEE;
$body: #A8DADC;

@group panel {
  origin: 200 140;

  back {
    letter-size: 0.48 7;
    text-size: 240 0;
    use-box: true;
    box-color: $panel;
  }

  title {
    text: "Bank of San Andreas";
    position: 8 4;
    letter-size: 0.36 1.4;
    color: $title;
    font: 3;
  }

  @group body {
    origin: 8 26;
    letter-size: 0.25 1;
    color: $body;
    shadow: 1;

    balance {
      text: "Balance: ~g~$1,500";
    }

    debt {
      text: "Debt: ~r~$200";
      position: 0 12;
    }
  }
}
```

A third set of colors is three changed lines at the top. With the three in a `@palette`, an editor changes them on the canvas as well.

## From text to picture

A test that says "this text is this screen" needs three steps: the text to a document here, the document to a display list in `@satd/layout`, and the display list to pixels in `@satd/raster`.

```ts
import { parseSheet } from "@satd/dsl";
import { buildDisplayList } from "@satd/layout";
import { createSurface, paintDisplayList, toPlainPixels } from "@satd/raster";



const { document, problems } = parseSheet(source);
const screen = { width: 640, height: 448 };
const list = buildDisplayList(document.textdraws, fontData, screen);
const [, surface] = createSurface(screen.width, screen.height);
const [, painting] = paintDisplayList(surface, list, textures);
const [, pixels] = toPlainPixels(painting.surface);
```

- `problems` is empty for a sheet that says what it means. A test should say so before it looks at a pixel.
- `fontData` is the widths of the glyphs, which `parseFontData` of `@satd/fonts` reads from a `fonts.dat`. `textures` are the font sheets and the sprites, read with `@satd/assets`. Both come from the tester's own copy of the game: this repository ships no file of the game's, as [The game files the editor reads](assets.md#policy) says.
- A screen of boxes alone needs no texture, and `EMPTY_TEXTURES` of `@satd/raster` will do.
- The three results each come with an error in their first place, which the lines above leave out. A test checks it.
- `pixels` is four bytes a pixel, row by row from the top left. Comparing two of them byte for byte is comparing two pictures.

A test that does not need pixels can compare texts: `printSheet(parseSheet(a).document)` and the same of `b` are equal exactly when the two sheets describe the same screen.

## What was left out

| Left out                                                                                                        | Why                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loops, repeat counts, templates with arguments                                                                  | A TextDraw made by a loop has no line of its own, so a canvas edit of one row has nowhere to go, and no name of its own, which is the Pawn variable a script compares a click with |
| A step between the rules of a group                                                                             | It ties where a row is to how many rows stand above it. A row that is commented out, mistyped, added or moved then moves every row below it                                        |
| Mixins, classes, selectors, a cascade                                                                           | A group's shared declarations already answer "five rows that differ in one line". A second way to share a look is a second thing to learn and to write back                        |
| A TextDraw inside a TextDraw                                                                                    | Rules that never nest are what lets a missing `}` be found at the next rule. The parent is a group, and the box of a panel is a rule like the others                               |
| Placing against another TextDraw by its name                                                                    | Names can repeat, a rename typed in the text would send what follows it to the corner, and a reorder would have to turn names into numbers                                         |
| A named value that holds two numbers, names inside a group                                                      | A name holds one value and is known everywhere. Anything more is a rule of scope to learn                                                                                          |
| A color of a palette that follows another, a palette in a palette                                               | A color is changed in one place. Two that go by each other are two places again                                                                                                    |
| A size for a group, anchors, percent, automatic layout                                                          | The game has no layout. A box takes its rectangle from the anchor, the wrap limit and the lines, and a group is an origin, what it shares, and what holds its rules together       |
| `width` and `height` in place of the text size and the letter size                                              | They would hide the game's rules, and the values would no longer be the game's                                                                                                     |
| Units, exponents                                                                                                | Canvas units are not pixels of any screen. No TextDraw needs an exponent, and the Pawn compiler does not raise them alike in every build                                           |
| `rgb()`, `hsl()`, decimal colors, `0x` colors with fewer than eight digits                                      | CSS counts alpha from 0 to 1 and the game from 0 to 255, so `rgba(0, 0, 0, 128)` would mean two things. A short `0x` color is the invisible one in Pawn                            |
| Second spellings: `1` and `0`, `on` and `off`, numbers for alignments, names for fonts, `colour`, single quotes | One spelling each, so that two people's sheets look alike. Each is reported with the spelling to use                                                                               |
| Functions, conditions, joining of texts, names inside texts                                                     | Arithmetic is for placing things                                                                                                                                                   |
| Texts and declarations over several lines                                                                       | A typo then never reaches the next line. `~n~` is the game's new line                                                                                                              |
| `\xNN` for a byte of the game's set                                                                             | The model's text is characters. Which character stands for which byte is the knowledge of `@satd/fonts`, which this package does not depend on                                     |
| `@import`, several screens in one file, a version line                                                          | One text is one document. An unknown `@word` is reported, so a later version can add one                                                                                           |
| Always printing `position` and `text`                                                                           | "Only what differs from the default" is one rule with no exception                                                                                                                 |
| Rewriting an origin, a shared declaration or a definition from the canvas                                       | Each is read by several TextDraws. A drag changes the TextDraw that was dragged. Only a palette is there to be changed for all of them                                             |
| Keeping a place on its name under a drag, as `($x + 5)`                                                         | A value that changes becomes the value itself, and the result says that it left its name. An offset grafted onto a name is arithmetic nobody wrote                                 |
| A formatter that tidies a sheet and keeps its groups and names                                                  | Not needed for the four jobs. `printSheet` of the parsed document is the plain form                                                                                                |
| Anything that is not a field of `ITextDraw`                                                                     | The hover color, shown and hidden states, layers, locks, notes. A document would lose them. A comment is where a note goes                                                         |
| Every rule of the game                                                                                          | Tildes, lengths, limits and click areas are `validateTextDraw`'s and `validateDocument`'s                                                                                          |

## Where the rules come from

| Rule                                                   | From                                                                                                                                                      |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The fields, their defaults and their order             | `ITextDraw` and `DEFAULT_TEXTDRAW` of `@satd/model`                                                                                                       |
| Which numbers are float32, and how one is written      | `toFloat32` and `formatFloat32` of `@satd/model`, and [Numbers](scripting.md#numbers)                                                                     |
| When the x of the text size is a place                 | [The three meanings of the text size](rendering/layout.md#the-three-meanings-of-the-text-size) and [The click area](rendering/selection.md#the-rectangle) |
| That a short `0x` color is not the color it looks like | [Colors](scripting.md#colors)                                                                                                                             |
| The stand-ins for the bytes from 176 up                | `encodeText` of `@satd/fonts`                                                                                                                             |
| What a write-back may change in a text a person wrote  | [What lossless round trip means](scripting.md#what-lossless-round-trip-means), which sets it for Pawn                                                     |
| The color names                                        | The named colors of CSS Color Module Level 4                                                                                                              |
