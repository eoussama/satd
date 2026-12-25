# The click area

Part of [How the game draws a TextDraw](../rendering.md).

A script can let a player click TextDraws with the mouse: it marks them with `TextDrawSetSelectable` and starts the selection with `SelectTextDraw`. The client then needs a rectangle for each of them. That rectangle is not the box and not the text. It is computed from the position and the text size alone.

## The rectangle

Each time the client draws a TextDraw, it stores a rectangle for it, in whole pixels. `trunc` drops the fraction.

Two values are used for text:

```text
wrap = sizeX * sx
cs   = sizeY * sx
```

Both are scaled by `sx`, also where they are used as a height.

| TextDraw           | Left                    | Top             | Right                      | Bottom                    |
| ------------------ | ----------------------- | --------------- | -------------------------- | ------------------------- |
| Left aligned text  | `trunc(X)`              | `trunc(Y)`      | `trunc(wrap)`              | `trunc(Y + cs)`           |
| Centered text      | `trunc(X - cs / 2)`     | `trunc(Y)`      | left + `trunc(cs)`         | `trunc(Y + wrap)`         |
| Right aligned text | `trunc(X - (wrap - X))` | `trunc(Y)`      | `trunc(X)`                 | `trunc(Y + cs)`           |
| Sprite or preview  | `trunc(x * sx)`         | `trunc(y * sy)` | `trunc(left + sizeX * sx)` | `trunc(top + sizeY * sy)` |

In the last row, left and top are the truncated values of the same row.

The client writes the left edge of right aligned text as `X - (wrap - X)`, in that order, and rounds each step to a 32-bit float as [The canvas](canvas.md) describes. That is `2 * X - wrap` in plain numbers, but a rounded step can land on the other side of a whole pixel. On a screen 1024 pixels wide, a TextDraw at `x = 171.75` with `sizeX = 21` stores a left edge of 516, where `2 * X - wrap` is 515.99997 and would store 515.

The right edge of left aligned text is written as `(wrap - X) + X`. In every case that was computed, that is `trunc(wrap)`.

What the two values of the text size mean here:

| TextDraw           | `sizeX`                                         | `sizeY`                    |
| ------------------ | ----------------------------------------------- | -------------------------- |
| Left aligned text  | The right edge, as a place on the canvas        | The height                 |
| Centered text      | The height                                      | The width, centered on `x` |
| Right aligned text | Sets the width, `sizeX - x`, to the left of `x` | The height                 |
| Sprite or preview  | The width                                       | The height                 |

## What the rectangle does not follow

- The box. The click area has no padding, its height is not the height of the lines, and it is stored whether the box is on or off.
- The text. A short word and a long word have the same click area. The letter size changes nothing.
- The height in units. For text the height is `sizeY * sx` pixels, which is `sizeY * sx / sy` units: about 7% less than `sizeY` on a 4:3 screen and about 24% more on a 16:9 screen.

The default text size is 1280 by 1280. A selectable TextDraw whose text size was never set can be clicked far beyond what it shows.

## Which TextDraw is hit

The cursor at pixel `(px, py)` hits a rectangle when:

```text
left <= px < right   and   top <= py < bottom
```

A rectangle whose right is not greater than its left, or whose bottom is not greater than its top, is never hit. So a TextDraw with a text size of zero or less on the axis that counts cannot be clicked.

The client tests every TextDraw from id 0 to id 2303 and keeps the last one that is hit.

- Only TextDraws that are selectable and have been drawn at least once are tested.
- The highest id under the cursor wins the click. A player's own TextDraw wins over a global one.
- A TextDraw that is drawn as text and has an empty text is never drawn, so it stores no rectangle and cannot be clicked. One whose text starts with an asterisk draws nothing but still stores its rectangle.
- A sprite or a preview that holds a texture slot is not drawn as text, and the client does not look at its text when it draws it. It stores its rectangle also when its text is empty or names no texture.

## Hover and click

- Every tested TextDraw whose rectangle holds the cursor is drawn with the hover color in place of its text color, not only the one that wins the click. Where two selectable TextDraws overlap under the cursor, both change color.
- The hover color is the one given to `SelectTextDraw`, with its alpha. For text it colors the glyphs. For a sprite or a preview it is the tint. The box keeps its color.
- A click is sent when the left mouse button is released while a TextDraw is hovered. It names the one with the highest id. The selection stays on.
- The Escape key ends the selection. The client then reports id 65535, which stands for none.

## Example

At 1920 by 1080, where `sx = 3` and `sy = 2.4107`:

| TextDraw                                         | Stored rectangle: left, top, right, bottom |
| ------------------------------------------------ | ------------------------------------------ |
| Left aligned at (100, 100), text size 200 by 20  | 300, 241, 600, 301                         |
| Centered at (320, 200), text size 20 by 100      | 810, 482, 1110, 542                        |
| Right aligned at (500, 100), text size 600 by 20 | 1200, 241, 1500, 301                       |
| A sprite at (100, 100), text size 50 by 50       | 300, 241, 450, 361                         |

The first one is 60 pixels high, which is 24.9 units, for a `sizeY` of 20.

## How this is known

| Rule                                                 | Known from | Where                                                                                                                                                                                          |
| ---------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The four rectangles and their truncation             | source     | `samp-r3` `CTextDraw.cpp`; `samp-r5` `closure_textdraw_render_text.cpp`; `samp-r4` section 22                                                                                                  |
| The order of the sums in the left and right edges    | source     | `samp-r3` `CTextDraw.cpp`; `resamp` `GUI/TextDraw/TextDraw.cpp`                                                                                                                                |
| The edge that differs from the plain sum by a pixel  | derived    | Computed from the row above and the rounding of [The canvas](canvas.md). Not seen in game                                                                                                      |
| Stored on every draw, whatever the box               | source     | `samp-r3` `CTextDraw.cpp`; `samp-r4` section 22                                                                                                                                                |
| The hit test and its edges                           | source     | `samp-r3` `CObjectSelection.cpp`, which uses the Windows `PtInRect` test                                                                                                                       |
| All ids are tested and the last hit wins             | source     | `samp-r3` `CObjectSelection.cpp`; `samp-r4` section 14.4                                                                                                                                       |
| Only selectable TextDraws that were drawn are tested | source     | `samp-r3` `CObjectSelection.cpp`                                                                                                                                                               |
| An empty text stores no rectangle on the text path   | source     | `samp-r3` `CTextDraw.cpp` (`Draw`, `DrawSpriteBox`, `RenderText`); `resamp` `GUI/TextDraw/TextDraw.cpp`                                                                                        |
| The hover color replaces the text color              | source     | `samp-r3` `CTextDraw.cpp`; `samp-r5`; `omp-docs` `SelectTextDraw.md` says the box is not highlighted. Not seen in game: the [picture](pictures.md) that shows it is of the client of `samp-r4` |
| Every hit TextDraw gets the hover color              | source     | `samp-r3` `CObjectSelection.cpp`. Not seen in game                                                                                                                                             |
| Click on button release, Escape reports 65535        | source     | `samp-r3` `CObjectSelection.cpp`; `samp-r4` section 14.4. Its `docs/phase3/m8a-notes.md` has a click reported on the original client, and says nothing of the release or of Escape             |
| A zero or negative text size cannot be clicked       | derived    | From the hit test. `omp-docs` says the same of the click callback                                                                                                                              |
| The height in units on each screen shape             | derived    | From `cs` being scaled by `sx`                                                                                                                                                                 |
| The example                                          | derived    | Computed from the rules                                                                                                                                                                        |

None of this was measured in the game. The edges of the rectangles can be, by sweeping the cursor with a hover color set, which is listed in [Still unknown](unknowns.md).

The keys in the last column are listed in [Sources](sources.md).
