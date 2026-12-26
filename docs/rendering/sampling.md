# Sampling

Part of [How the game draws a TextDraw](../rendering.md).

The parts before this one say where every rectangle goes. This one says how its pixels get their color. It decides whether text in the editor has the look of the game or only its layout.

## Rectangles are not snapped

Every rectangle, of a glyph, a box, a sprite or a preview, is handed to the graphics card at its fractional position. Nothing is rounded to whole pixels on the way.

What this part says of glyphs, boxes and sprites was held to [pictures of the running game](pictures.md), pixel by pixel. Where that is so the table at the end says it.

## Glyphs

| Property | Value                                                                                        |
| -------- | -------------------------------------------------------------------------------------------- |
| Texture  | One of the two sheets, see [Text](text.md)                                                   |
| Filter   | Linear, between the four nearest texels. The font code sets it each time it draws its buffer |
| Mipmaps  | None. Each sheet has one level                                                               |
| Color    | The sheet is white, so a glyph has the color of the text                                     |
| Alpha    | The alpha of the texel times the alpha of the text color                                     |
| Blending | Over what is behind it, by that alpha                                                        |

The sheet's own file says to read it without filtering. The font code overrides that.

A glyph is almost never drawn at the size it has on the sheet. At 1920 by 1080 with the default letter size, about 31.5 by 37.8 texels are spread over 46.08 by 27 pixels: stretched to 146% across and squeezed to 71% down. That, with the linear filter, is the soft look of game text.

Small text is squeezed a lot, and with no mipmaps the filter skips texels. Thin strokes break up. That is how the game looks, and the editor shows it.

### The sheets have few alpha levels

The sheets are stored as DXT3, which keeps 4 bits of alpha for each texel. The stock sheets use even fewer levels than that allows.

| Sheet   | Fonts   | Alpha levels in use                                   | Highest |
| ------- | ------- | ----------------------------------------------------- | ------- |
| `font2` | 0 and 2 | 11: 0, 34, 51, 102, 136, 153, 170, 187, 221, 238, 255 | 255     |
| `font1` | 1 and 3 | 10: 0, 17, 34, 68, 85, 102, 136, 153, 204, 221        | 221     |

Two things follow.

- The edges of the glyphs have coarse steps. Text that is smoothed more finely than this looks better than the game, and is wrong.
- `font1` never reaches full alpha. The solid inside of a glyph of font 1 or font 3 is drawn at 221 of 255, about 87%, even when the text color is fully opaque. Fonts 0 and 2 reach 255.

## Boxes

A box has no texture. Each pixel it covers gets the box color: solid if the alpha is 255, blended over what is behind it otherwise.

## Sprites and previews

| Property            | Value                                                              |
| ------------------- | ------------------------------------------------------------------ |
| Filter              | Linear. The client sets it before each sprite                      |
| Mipmaps             | Not used. The filter the client sets is the one without mipmaps    |
| Texture coordinates | From `1 / 1024` to `1 + 1 / 1024`, across and down                 |
| Color               | The texel times the text color, channel by channel, alpha included |

The texture coordinates are not 0 to 1. The game shifts every picture by 1/1024 of its own size. That is small, and seen: without it, the sprites of 128 by 128 texels in a [picture of the game](pictures.md) would be off by 6.9 of 255 on average, where they are off by 0.5.

| Texture size | The shift in texels |
| ------------ | ------------------- |
| 64           | 1/16                |
| 256          | 1/4                 |
| 512          | 1/2                 |
| 1024         | 1                   |

A model preview is a texture of 256 by 256, so it is read a quarter of a texel off.

The picture of a button that a token draws in a text has the same texture coordinates. No filter is set for it. See [Inline tokens](tokens.md).

## The alpha of the screen

The screen the game draws on has an alpha channel of its own. In a screen mode of 32 bits with 8 for each color, which is the usual one, the engine asks for a back buffer with 8 bits of alpha beside them, and takes one without it only if the graphics card has no other. The engine also lists a mode of 32 bits with 10 for each color, which has 2 bits of alpha where a card offers it. In a 16-bit mode the back buffer has no alpha.

Nothing sets a blend of its own for that channel, so Direct3D blends it with the factors it blends the colors with:

```text
alpha after = a * a + alpha before * (1 - a)
```

`a` is the alpha a pixel is blended by, from 0 to 1. The 2D pass blends by the alpha of what it draws and never by the alpha of the screen, so nothing in it reads that channel back, and a player never sees it. A renderer can keep in the alpha of its own surface whatever it has a use for.

## Pixels and edges

### Half a pixel

Direct3D 9, which the game draws with, counts a pixel's center as a whole coordinate. A browser's canvas and WebGL count it as a half. A rectangle at the same numbers therefore falls half a pixel differently, and a texture is filtered half a pixel differently.

The game's engine does not correct for this. Its 2D layer copies the corners it is given into the buffer that Direct3D draws from, unchanged, and the game's own drawing routines add nothing on the way. So the Direct3D rule applies as it stands. A renderer that counts pixel centers at halves gets the same pixels by drawing everything half a pixel further right and further down.

[Pictures of the running game](pictures.md#where-a-pixels-center-is) confirm it. On those that lost nothing when they were saved, text painted with pixel centers at whole coordinates falls on the game's to a hundredth of a pixel. Painted with centers at halves, it is off by as much as 211 of 255 along the edges of its letters, and boxes start or end a row or a column too early.

#### The left edge of a glyph

The rule shows at the left edge of a glyph. The part of the sheet a glyph samples is cut short at its top, its bottom and its right, but not at its left: it starts right on the line between the glyph's cell and the cell before it. See [Text](text.md). A pixel whose center lies less than half a texel from the left edge of the rectangle is filtered from both sides of that line. Right on the edge it is half the last column of texels of the cell to the left and half the first column of the glyph's own.

With pixel centers at whole coordinates, a glyph whose pen is on a whole pixel has its first column of pixels right on that edge, and a pixel right on a left edge is drawn. See [Edges](#edges).

Most cells end in empty texels, so nothing shows. On the stock sheets three cells have ink in their last column:

| Sheet   | The cell, and how much of its last column has ink | The glyph to its right, which shows it |
| ------- | ------------------------------------------------- | -------------------------------------- |
| `font2` | Slot 55, the `W` of font 0: 23 texels             | Slot 56, the `X` of font 0             |
| `font2` | Slot 100, the `Æ` of font 0: 5 texels             | Slot 101, the `Ç` of font 0            |
| `font2` | Slot 177, the `W` of font 2: 1 texel              | Slot 178, the `X` of font 2            |

`font1` has none. So an `X` of font 0 has a faint line down its left side: the right edge of the `W`, at half its alpha where the pen is on a whole pixel, and fainter at other places. No picture at hand has such an `X`. Every rule that gives the line was seen on other letters.

### Edges

A box or a sprite ends where its fractional edge falls. Without antialiasing a pixel is either inside or outside: it is drawn when its center lies inside the rectangle. Direct3D takes a center that lies right on the left or the top edge as inside, and one right on the right or the bottom edge as outside, so that two rectangles side by side draw no pixel twice and leave none out. Pictures show it so for boxes, sprites and previews.

With multisampling switched on, the edge is smoothed. That was seen too, on a card that takes four samples a pixel and puts them together as light. See [What pictures of the game show](pictures.md#with-antialiasing-on). Which of the two a player sees depends on their settings. The editor draws hard edges, which is the game with antialiasing off.

### The edge of a texture

Neither the font code nor the sprite routine sets how a texture is read past its own edge. Whatever was set last is used.

- The game's HUD pass sets it at its start: the read is held at the edge. The pass the game runs after its screen fade sets the same.
- Before it draws the 3D scene, the game sets it to wrap around to the other side.

So on a frame where the HUD pass ran, the read is held at the edge while the TextDraws are drawn. [Pictures of the game](pictures.md) show it held, on the letters `p` and `P` of font 1: their cells are the first of a row of the sheet, and a pixel near the left edge of the glyph reads past the left edge of the sheet. On a frame where the HUD pass did not run, wrapping may still be in force. That was not seen. The text that is drawn after the fade is read held at the edge on either frame. See [The text that is drawn after the fade](#the-text-that-is-drawn-after-the-fade).

It matters in four places.

- The left edge of a glyph whose cell is in the first column of a sheet.
- The last row of a sheet. Its short glyphs are sampled down to the bottom edge of the sheet and a little past it.
- The right and bottom edges of a sprite, whose texture coordinates end 1/1024 past the edge.
- The extra glyph after a token that ends a line, which lies wholly off the sheet. See [Inline tokens](tokens.md).

The extra glyph was not seen. It is listed in [Still unknown](unknowns.md).

## What is not settled

### Dithering

The engine's driver switches dithering on whenever the graphics card offers it. Dithering is how a card shows a color the screen cannot hold exactly: it rounds some pixels up and some down, in a pattern. A screen mode of 32 bits holds 8 bits for each of red, green and blue, which is what every color here is worked out in, so there is nothing to dither. In a 16-bit mode a color has 5 or 6 bits for each, and a card may then dither everything it draws, text and boxes included, in a pattern of its own. No measurement was made. The editor draws a 32-bit screen.

### Blending of a sprite that follows a box

The routine that draws a box switches off the blending that uses the alpha of the color, once it is done. The font code switches it back on each time it empties a buffer that holds text. The routine that draws a sprite sets neither.

A sprite or a preview that holds no texture slot is text to the font code, in a font of its own, 4 or 5. The buffer is emptied before its text is written when it holds text of another font, and emptied of its text before the next text of another font is written. Each of the two switches the blending back on, whatever that text draws. See [Draw order](order.md).

The layer below, the engine's Direct3D 9 driver, blends a rectangle when one of two things holds: that state is on, or the texture is flagged as having alpha.

| The sprite's texture    | When its alpha and the alpha of the tint count                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| Flagged as having alpha | Always                                                                                                        |
| Not flagged             | Only while the state is on. After a box, and until the font buffer is next emptied, the sprite is drawn solid |

When the TextDraws start, the state is on if the game's own 2D pass printed any text, which it does while the HUD is shown. Otherwise it is as the last thing drawn left it.

The engine sets the flag when it reads a texture from its dictionary, and not always from the same place.

| The texture    | Where its flag comes from                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Compressed     | The file: bit 0 of the flags in the texture's header                                                                  |
| Not compressed | The pixel format the texture is created with. 8888, 4444 and 1555 have alpha. 888, 565, 555 and luminance 8 have none |

So the bit in the header counts for a compressed texture, and for a cube map, which is flagged by it too. For any other it does not: a texture stored as 8888 is flagged whatever its header says, and one stored as 888 is not. In the stock files examined the header and the format agree for every texture that is not compressed. A texture a server hands its players can have the two apart. With a palette, the pixel format is that of the palette's colors, 8888 or 888. A texture whose header names no pixel format is created from its Direct3D format, and flagged by that. The header and its fields are in [The game files the editor reads](../assets.md#the-texture-header).

`LD_SPAC:white`, the usual texture for a flat rectangle, is not flagged: it is compressed, as DXT1, and the bit in its header is off. A half transparent rectangle made from it should come out solid when a TextDraw with a box and a lower id is on the screen and no text was emptied from the buffer between the two. A model preview is drawn from a texture that the client creates with alpha.

Two of the cases were seen in [pictures of the game](pictures.md). A sprite that is not flagged is blended by its tint where no box was drawn before it, and one that is flagged is blended right after a box. The third, a sprite that is not flagged after a box, was not seen. It is listed in [Still unknown](unknowns.md).

### The alpha test

Whenever it blends, the engine's driver also tests the alpha of each pixel it is about to draw, and leaves the pixel out when the test fails. It switches the test on and off together with the blending. The alpha it tests is the one it blends by, and the test passes when that alpha is greater than a reference.

| Who sets the reference                                               | To | What is left out                                      |
| -------------------------------------------------------------------- | -- | ----------------------------------------------------- |
| The game's HUD pass, at its start                                    | 0  | Pixels with an alpha of 0, which would change nothing |
| The game, before it draws the 3D scene and before it draws its menus | 2  | Pixels with an alpha of 0, 1 or 2                     |

The font code, the box routine, the sprite routine and the client set neither the test nor the reference. So on a frame where the HUD pass ran, the reference is 0 while the TextDraws are drawn, and the test changes no pixel. On a frame where it did not run, the reference may still be 2, and the faintest pixels would be left out: those whose alpha comes to 1 or 2 of 255. Neither was seen. The editor draws the frame on which the HUD pass ran.

### The text that is drawn after the fade

Text that is still in the font buffer when the last TextDraw has been drawn reaches the screen after the game's screen fade. See [Draw order](order.md). By then the game has run the pass it draws after the fade, which sets three things at its start.

| What that pass sets              | To                                               | What it does to that text                                                     |
| -------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- |
| The read past a texture's edge   | Held at the edge                                 | The read is held, whatever the frame started with                             |
| The filter                       | Nearest: the one texel a pixel's center falls in | It stays until the font code draws glyphs, which is after the buttons         |
| Blending by the alpha of a color | Off                                              | Nothing. The font code switches it back on when it starts to empty the buffer |

The font code sets the linear filter each time it draws the glyphs it has collected, so the glyphs of that text are filtered like all others. The picture of a button is drawn the moment the font code reaches it, before the glyphs that are emptied with it, and no filter is set for it. So the buttons of the text that is left at the end are read with the nearest filter. The one exception is a button reached after 384 glyphs or more of the same emptying: glyphs were drawn before it, and it is read with the linear filter.

The read held at the edge decides what the extra glyph after a token that ends a line shows. See [Inline tokens](tokens.md). For the text that is left at the end it is the last row of the sheet, on every frame.

None of this was seen in the game. It is listed in [Still unknown](unknowns.md).

### What the graphics card decides

The rules of this part say what the game asks the graphics card for. A few things the card settles by itself, and none of the sources says how.

- How finely it places an edge. A card keeps a position to a part of a pixel, such as a sixteenth or a two hundred fifty-sixth. An edge that falls nearer than that to the center of a pixel can take the pixel or leave it.
- How finely it weighs the texels the linear filter mixes.
- How it rounds a color it has blended.
- Whether it smooths edges, when multisampling is on. See the section on edges above.
- Whether and how it dithers in a 16-bit mode. See the section on dithering above.

The editor's reference works every pixel out exactly and rounds it once, to the nearest whole number. Its picture is the game's to the last bit only on a card that does the same. On any other, a pixel right at an edge and the last step of a color can differ. On the cards that [pictures of the game](pictures.md) were taken with, letters and flat colors come out within 3 of 255 of the exact value, nearly all of them within 1, and pictures from a compressed texture within 6.

## A crisp view is an inspection mode

Drawing the sheets with no filter, each texel a clean block, gives sharp pixel-art letters. No player ever sees that. The game always filters, and it almost never draws a glyph at its own size.

The editor's normal view filters the way the game does, at the resolution the user picks. A crisp view is still useful, to see where a cell ends, how rectangles overlap or which texels a glyph samples. It is offered as a mode for looking closely, and is labeled as not being the game's look.

The same goes the other way. Text drawn from an outline font, or smoothed by the browser, is cleaner than the game and is not what the player gets.

## What the renderer does

| Step           | Rule                                                                            |
| -------------- | ------------------------------------------------------------------------------- |
| Resolution     | Draw at the chosen screen size. Do not draw at 640 by 448 and scale the picture |
| Positions      | Keep them fractional                                                            |
| Glyph texture  | The part of the cell given in [Text](text.md), linear filter, no mipmaps        |
| Glyph color    | The text color, with its alpha times the texel's alpha                          |
| Sprite texture | The whole picture shifted by 1/1024, linear filter, no mipmaps                  |
| Sprite color   | The texel times the text color                                                  |
| Button picture | The whole picture shifted by 1/1024. Linear filter, nearest after the fade      |
| Blending       | Source over, by alpha                                                           |
| Alpha test     | None. With its reference at 0 it leaves out only what would change nothing      |

### What it paints again

The game draws every TextDraw anew on every frame. The renderer keeps the picture of a screen, and paints again only the pixels that can have changed. The result is the same, to the last bit.

| Step                       | What is kept                                                                                                                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout, `layoutScreenFrom` | The layout of every TextDraw that is the same as the last time and finds the same font buffer. One that was only moved keeps the reading of its text                                |
| Display list, `getRuns`    | The runs of the list. A run is one box, sprite, preview or button, or glyphs of one TextDraw with nothing painted between them. What did not change is the same run in two lists   |
| Quads on the graphics card | Those of every run that is in both lists, reads the same texture and is painted under the same settings. The others are worked out and handed over, and nothing else is             |
| Pixels of the screen       | Every pixel outside the rectangles of the runs that changed, where they were and where they are. Inside them the screen starts over from its color, with every quad that reaches in |

Leaving a pixel as it is gives the same picture because of what a pixel is made from: the color the screen starts from, and the quads that cover it, one over the other in the order of the list. A quad covers whole pixels, and what it puts on one follows from the quad and the place of the pixel alone. A pixel outside those rectangles is covered by the same quads in the same order as before. Rectangles that lie close together are taken as one.

The whole screen is painted when it is new, when its size or the color it starts from is another, after the graphics card was taken away, and when more than a thousand runs are gone from it or new on it.

A display list is never changed in place. One that is would be taken for the list it was.

## How this is known

| Rule                                                            | Known from    | Where                                                                                                                                                                                           |
| --------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rectangles are passed on as floats                              | source, game  | `gta-m` `font.cpp` (`PrintChar`), `sprite2d.cpp`, and the [pictures](pictures.md)                                                                                                               |
| Glyphs are drawn with the linear filter                         | source, game  | `gta-m` `sprite2d.cpp` (`RenderVertexBuffer`); `gta-r` `Sprite2d.cpp`, and the [pictures](pictures.md)                                                                                          |
| The sheets have one mip level and are flagged unfiltered        | file          | `stock` `models/fonts.txd`, parsed                                                                                                                                                              |
| The sheets are white, and their alpha levels                    | file, game    | `stock` `models/fonts.txd`, decoded for this reference. That fonts 1 and 3 stop at 221 was seen: [pictures](pictures.md)                                                                        |
| Alpha blending in the 2D pass                                   | source, game  | `gta-r` `app_game.cpp` (`Render2dStuff`); `gta-m` `hud.cpp`, `font.cpp` (`RenderFontBuffer`), and the [pictures](pictures.md)                                                                   |
| The scale figures at 1920 by 1080                               | derived       | From the glyph rectangle and the sampled part of the cell                                                                                                                                       |
| A box is solid at alpha 255 and blended otherwise               | source, game  | `gta-m` `sprite2d.cpp` (`DrawRect`), and the [pictures](pictures.md)                                                                                                                            |
| Sprites are drawn with the linear filter                        | source, game  | `samp-r3` `ScriptAndTasks.cpp`; `samp-r5` `closure_textdraw_native_sprite.cpp`; `gta-r` `rwplcore.h` for the name of the filter; the [pictures](pictures.md)                                    |
| Texture coordinates start at 1/1024                             | source, game  | `gta-m` `sprite2d.cpp` (`SetVertices`), and the [pictures](pictures.md)                                                                                                                         |
| Where Direct3D 9 puts a pixel's center                          | derived, game | General knowledge of Direct3D 9, not read in these sources. Seen in every one of the [pictures](pictures.md)                                                                                    |
| Which pixels right on an edge Direct3D 9 draws                  | derived, game | General knowledge of Direct3D 9, not read in these sources. Seen on the left edges of boxes, sprites and glyphs that fall on a whole pixel, and on right edges that do: [pictures](pictures.md) |
| The engine hands rectangles on unchanged                        | source, game  | `gta-m` `d3d92drend.c` in its RenderWare part, `handy.cpp`, `sprite2d.cpp`, and the [pictures](pictures.md)                                                                                     |
| A glyph is sampled from the left edge of its cell               | source, game  | `gta-m` `font.cpp` (`PrintChar`), and the [pictures](pictures.md)                                                                                                                               |
| The cells whose last column of texels has ink                   | file          | `stock` `models/fonts.txd`, decoded for this reference                                                                                                                                          |
| The line left of an `X` of font 0                               | derived       | From the two rows above, the two rows on Direct3D 9, and the linear filter, each of which was seen. The line itself was not                                                                     |
| What sets the read past a texture's edge                        | source, game  | `gta-m` `hud.cpp` (`Draw`, `DrawAfterFade`), `handy.cpp` (`DefinedState`). That it is held while the TextDraws are drawn was seen: [pictures](pictures.md)                                      |
| What the pass after the fade sets                               | source        | `gta-m` `hud.cpp` (`DrawAfterFade`), `Main.cpp` (`Render2dStuffAfterFade`)                                                                                                                      |
| What the text left at the end is drawn under                    | derived       | From the row above and `gta-m` `font.cpp` (`RenderFontBuffer`), `sprite2d.cpp` (`RenderVertexBuffer`, `Draw`). Not seen in game                                                                 |
| Which routines switch blending by vertex alpha                  | source        | `gta-m` `sprite2d.cpp` (`DrawRect`, `Draw`), `font.cpp` (`RenderFontBuffer`)                                                                                                                    |
| The text of a sprite with no slot switches it back on too       | derived       | From the row above and `gta-m` `font.cpp` (`SetFontStyle`, `RenderString`). Not seen in game                                                                                                    |
| The driver blends for the state or for a texture's alpha        | source        | `gta-m` `d3d9rendst.c`, in its RenderWare part                                                                                                                                                  |
| Where the flag of a texture comes from when it is read          | source        | `gta-m` `d3d9texdic.c` (`_rwD3D9NativeTextureRead`), `d3d9raster.c` (the table of pixel formats)                                                                                                |
| The header and the format agree in the stock files              | file          | `stock` `models/fonts.txd`, `models/hud.txd`, `models/particle.txd` and `models/txd`, parsed for this reference                                                                                 |
| `LD_SPAC:white` is compressed, with the bit off                 | file          | `stock` `models/txd/LD_SPAC.txd`, parsed for this reference                                                                                                                                     |
| A sprite with no alpha is solid after a box                     | derived       | From the rows above on blending and on the flag. Not seen in game. That one with alpha is not, and that one without is blended where there was no box, was: [pictures](pictures.md)             |
| What the graphics card settles by itself                        | derived       | General knowledge of graphics cards, not read in these sources                                                                                                                                  |
| Smoothed edges with multisampling on, and how far off a card is | game          | The [pictures](pictures.md)                                                                                                                                                                     |
| Dithering is on where the card offers it                        | source        | `gta-m` `d3d9rendst.c`, in its RenderWare part                                                                                                                                                  |
| Dithering shows in a 16-bit mode only                           | derived       | General knowledge of Direct3D 9, not read in these sources. Not seen in game                                                                                                                    |
| The back buffer has an alpha channel where the card has one     | source        | `gta-m` `d3d9device.c`, in its RenderWare part                                                                                                                                                  |
| No blend is set for the alpha channel alone                     | source        | `gta-m` `d3d9rendst.c`, which sets no such state; `Main.cpp` (`Render2dStuff`) and `hud.cpp` (`Draw`) for the factors                                                                           |
| What the alpha of the screen comes to                           | derived       | From the two rows above and how Direct3D 9 blends, which is general knowledge. Not seen in game                                                                                                 |
| The alpha test goes with the blending, and its function         | source        | `gta-m` `d3d9rendst.c` (`_rwD3D9RenderStateVertexAlphaEnable`, `_rwD3D9RWSetRasterStage`)                                                                                                       |
| Who sets the reference of the alpha test, and to what           | source        | `gta-m` `hud.cpp` (`Draw`), `handy.cpp` (`DefinedState`, `DefinedState2d`), `Main.cpp` (`Idle`, `FrontendIdle`)                                                                                 |
| What the alpha test leaves out on each kind of frame            | derived       | From the two rows above. Not seen in game                                                                                                                                                       |

The keys in the last column are listed in [Sources](sources.md).
