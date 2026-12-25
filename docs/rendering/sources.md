# Sources

Part of [How the game draws a TextDraw](../rendering.md).

Every part ends with a table that names where each rule was read. This page lists what those names stand for, and how far each one can be trusted.

The game and the client are closed. What is known comes from people who took them apart, from the open.mp server, from the game's own data files, and from pictures of the game that others took. Their code is not copied into this project: the rules are facts, and the project's code is written from the rules.

Each source is pinned to the commit that was read.

## The game

| Key           | What it is                                                                                                                                                                     | License     | How strong                                                                                                                                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gta-m`       | [Almamu/gtasa-windows-matching](https://github.com/Almamu/gtasa-windows-matching/tree/ea41f44e753c5fc22fce41bf5ec6ef0f038582de), a decompilation of GTA San Andreas 1.0 for PC | GPL-3.0     | The strongest. Its goal is source that compiles back to the original bytes, function by function, and it records `CFont::RenderString` as matched. It wins when sources disagree. Its build was not re-run for this work                                       |
| `gta-r`       | [gta-reversed/gta-reversed](https://github.com/gta-reversed/gta-reversed/tree/7beed6d04dc4a113dcce06e096c1d432882896de), the game rewritten by hand from the binary            | None stated | Good and readable, with known slips in the font code. It restores only three of the four color bytes after a shadow, it declares the outline and shadow sizes unsigned, and it draws nothing for the exclamation mark of font 3. `gta-m` is right on all three |
| `gta-android` | [Almamu/gtasa-android-matching](https://github.com/Almamu/gtasa-android-matching/tree/3522df1564fa94741cebb7b71bcb704e87d20e52), the same work for the Android build           | GPL-3.0     | Used only to say where the mobile engine differs from the PC one                                                                                                                                                                                               |

Files read in `gta-m`, under `src/Game/`: `Renderer/font.cpp`, `Renderer/font.h`, `Renderer/sprite2d.cpp`, `Renderer/sprite2d.h`, `Renderer/Sprite.h`, `Maths/Rect.h`, `FrontEnd/hud.cpp`, `FrontEnd/hud_colour.cpp`, `FrontEnd/Frontend.cpp`, `Text/messages.cpp`, `Core/ControllerConfig.cpp`, `Core/Init_overlay.cpp`, `Core/Main.cpp`, `Core/dma.h`, `Renderer/glass.h`, `RwStuff/handy.cpp`, `RwStuff/d3d9texdic.c`, `RwStuff/d3d9raster.c`. And in its RenderWare part, under `src/RenderWare/driver/d3d9/`: `d3d9rendst.c`, `d3d92drend.c` and `d3d9device.c`. The original machine code of `CFont::RenderString`, at address `0x719B40`, was recovered from the history of the same repository and settles how the text color is restored after a shadow. So were those of `CFont::RenderFontBuffer`, at `0x719840`, which settles what an entry with no bytes prints, and of `CFont::ProcessCurrentString`, at `0x71A220`, which settles how the rest of a text is lost when a color token is put back, and of `CFont::SetFontStyle`, at `0x719490`, which settles that fonts 4 and 5 are each printed in a style of their own. The same history has the listing of the game's data, which gives where the font code keeps its two width tables (`0xC718B0`), its two sheets (`0xC71AD0`) and the button pictures (`0xC71AD8`), and where the panes of falling glass start (`0xC71BF8`). `gta-r` gives the same four addresses.

One of the work notes of `gta-m` was read as well, `docs/journal/2026-12-06-2328-wina-doppler-clock-x87.md`. It records that the processor rounds every step of floating point arithmetic to 32 bits while the game draws, measured in the original game under Wine.

Files read in `gta-r`, under `source/`: `game_sa/Font.cpp`, `game_sa/Font.h`, `game_sa/FontSpecifiers.h`, `game_sa/Glass.h`, `game_sa/Sprite2d.cpp`, `game_sa/Hud.cpp`, `game_sa/HudColours.cpp`, `game_sa/TxdStore.cpp`, `game_sa/FileLoader.cpp`, `game_sa/Plugins/CollisionPlugin/CollisionPlugin.cpp`, `game_sa/common.h`, `game_sa/RenderWare/rw/rwplcore.h`, `app/app_game.cpp`.

File read in `gta-android`: `src/Code/Renderer/font.cpp`.

## The SA-MP client

| Key           | What it is                                                                                                                                                                                                         | License     | How strong                                                                                                                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `samp-r3`     | [ts03-coder/samp-re](https://github.com/ts03-coder/samp-re/tree/4035427d3ee9135ed158388d721ca60fc23ce328), the 0.3.7-R3-1 client rebuilt in C++                                                                    | None stated | Strong. Its functions replace the original's one by one inside the running client, and it ships tests that run both on the same data                                                                                                                            |
| `samp-r4`     | [ghosty2004/sandrust-mp](https://github.com/ghosty2004/sandrust-mp/tree/cecba156034ff83940820fc51f05f85851d2b587), a client written anew after 0.3.7-R4 that runs in the original game, with notes on the original | MPL-2.0     | Strong for what it labels as observed in the code. It labels what it inferred and what it does not know. Its work notes measure the original client: they compare the Direct3D calls of the two clients for the same script. Its pictures are of its own client |
| `samp-r5`     | [Dryxio/samp-source](https://github.com/Dryxio/samp-source/tree/6dff3305ecdb80cd41805fcf22fc2ffd366939d8), a reconstruction of the 0.3.7-R5 client that aims at matching                                           | None stated | Strong for the functions its evidence files mark as matched: text drawing, the sprite loader, the preview camera, peds and vehicles. Some files are proposals it has not accepted yet. Its claims were not re-run                                               |
| `resamp`      | [1therealcloud/ReSAMP](https://github.com/1therealcloud/ReSAMP/tree/40cd04cbb3a230f55840f73201b5a741cdb9fc88), a rebuild of the 0.3.7-R5 client                                                                    | None stated | Agrees with the others. Its font code shares a lineage with the Android decompilation, so it is not an independent witness for the font rules                                                                                                                   |
| `samp-dashr`  | [dashr9230/SA-MP](https://github.com/dashr9230/SA-MP/tree/44395b4a615356015573fac7ac17908646378caf), a decompilation of the 0.3.7-R5-1 client                                                                      | None stated | Used for one point: the client's number insertion call does nothing                                                                                                                                                                                             |
| `samp-2008`   | The SA-MP team's own source from 2007 and 2008, as kept in [Just-Archives/SA-MP](https://github.com/Just-Archives/SA-MP)                                                                                           | Not open    | The original code, but older than 0.3.7. It has no sprites, previews or click areas, and its text limit is 256. Used for the draw mapping, the 640 and 448 constants and the server's defaults. Read, never copied                                              |
| `libsamp`     | [Knogle/libsamp](https://github.com/Knogle/libsamp/tree/ba17472211ee60b211d5b564f8150a0e80367177), notes of a replacement client checked against the original                                                      | MIT         | Has traces and screenshots of the original 0.3.7-R5 client running. It marks what it observed and what it still has to verify                                                                                                                                   |
| `samp-mobile` | [AthallahDzaki/SAMPMobile](https://github.com/AthallahDzaki/SAMPMobile), a reimplementation of the client for Android                                                                                              | Not checked | Used for one point: it draws a model preview upside down. Read at its head, with no commit pinned                                                                                                                                                               |

Files read in `samp-r3`, under `samp-re/src/`: `game/CTextDraw.cpp`, `game/util/ScriptAndTasks.cpp`, `game/FontMenuPad.cpp`, `gui/Snapshot.cpp`, `gui/Labels.cpp`, `gui/CObjectSelection.cpp`, `gui/PlayerTags.cpp`, `gui/WndProc.cpp`, `net/pools/SimplePools.cpp`, `net/Pools.h`, `net/rpc/ScriptRPCObjects.cpp`, `main/SampMain.cpp`.

Files read in `samp-r4`: `docs/re/subsystems/ui-rendering.md`, whose section numbers are quoted in the tables, `docs/phase3/m8a-notes.md`, `docs/phase3/trace-notes.md`, `docs/GALLERY.md`, `tools/e2e/m8a.sh`, `tools/e2e/probe/m8afs.pwn`, `tools/diff/visual-scenario.sh` and `tools/trace/d3d_diff.py`. The pictures under `docs/img/` were compared too: those of texts and sprites in [What pictures of the game show](pictures.md), those of previews in [The models a preview draws](../models.md#what-pictures-settled).

Files read in `samp-r5`, under `client/saco/`: `closure_textdraw_render_text.cpp`, `closure_textdraw_set_text.cpp`, `closure_textdraw_texture_loader.cpp`, `closure_textdraw_txd.cpp`, `closure_textdraw_native_sprite.cpp`, `closure_preview_renderer_owner.cpp`, `closure_ped_preview_render.cpp`, `closure_vehicle_preview_render.cpp`.

Files read in `resamp`, under `source/`: `GUI/TextDraw/TextDraw.cpp`, `GUI/TextDraw/ModelPreview.cpp`, `Renderer/Font.cpp`, `Renderer/ScreenScale.h`.

File read in `samp-dashr`: `saco/game/font.cpp`.

Files read in `samp-2008`: `saco/game/textdraw.cpp` and `server/textdrawpool.cpp`.

File read in `libsamp`: `docs/re/textdraw_render_stack.md`.

File read in `samp-mobile`: `game/textdraw.cpp`.

## The open.mp server and its documentation

| Key          | What it is                                                                                                                                                      | License     | How strong                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| `omp`        | [openmultiplayer/open.mp](https://github.com/openmultiplayer/open.mp/tree/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5), the server                                 | MPL-2.0     | The real thing for what the server stores, trims and sends                                         |
| `omp-sdk`    | [openmultiplayer/open.mp-sdk](https://github.com/openmultiplayer/open.mp-sdk/tree/08cc69a32d96c0eb8fe063d26c78259e54ca853f)                                     | MIT         | The real thing for the server's limits                                                             |
| `omp-stdlib` | [openmultiplayer/omp-stdlib](https://github.com/openmultiplayer/omp-stdlib/tree/716125eaed368456dd8e243bf63e642b7002463c), the Pawn includes                    | MPL-2.0     | The real thing for the script API                                                                  |
| `omp-docs`   | [openmultiplayer/web](https://github.com/openmultiplayer/web/tree/842c4dee12ed56f7dca3e77b6f5961709e21e4c4), the documentation under `frontend/docs/scripting/` | None stated | Says what scripters are told. Several of its statements about drawing are contradicted by the code |

Files read in `omp`: `Server/Components/TextDraws/textdraw.hpp`, `Shared/NetCode/textdraw.hpp`, `Server/Components/Pawn/Scripting/TextDraw/Natives.cpp`, `Server/Components/Pawn/Scripting/TextDraw/PlayerNatives.cpp`, `Server/Components/Pawn/format.cpp`.

Files read in `omp-sdk`, under `include/`: `values.hpp`, `Impl/pool_impl.hpp` and `Server/Components/TextDraws/textdraws.hpp`.

File read in `omp-stdlib`: `omp_textdraw.inc`.

Files read in `omp-docs`: the `TextDraw` and `PlayerTextDraw` pages under `functions/`, and `textdraws.md`, `textdrawsprites.md`, `gametextstyles.md` and `limits.md` under `resources/`.

## Pictures of the running game

Projects that publish pictures of TextDraws in the game together with the script that made them. Nothing else of them was used. What the pictures show, and how they were compared, is in [What pictures of the game show](pictures.md). The pictures of `samp-r4`, above, are the fourth set.

| Key         | What it is                                                                                                                                                                 | License      | How strong                                                                                                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nexquery`  | [nexquery/samp-textdraw-editor](https://github.com/nexquery/samp-textdraw-editor/tree/c3bf06d5de8acdc3d1d0f7b5c0e4eb8b8fd8331d), a TextDraw editor that runs in the game   | None stated  | The strongest. Pictures of the SA-MP client that lost nothing when they were saved, and the project they show, exported. The title of that project was changed since, and one color of it seems to have been, by one step |
| `pb-plus`   | [Walter-Correa/Progress-Bar-Plus](https://github.com/Walter-Correa/Progress-Bar-Plus/tree/b137148d93b41e9ced9415e9cecdb1647e909b47), a progress bar include and its editor | MPL-2.0      | As strong. The one text whose script was changed since, the status line, is read off the pictures: its words, and the color of the first one                                                                              |
| `wild-west` | [DignitySAMP/Wild-West-Roleplay](https://github.com/DignitySAMP/Wild-West-Roleplay/tree/97717002a9a6e06472a8069936f1726fdcb5129e), a gamemode                              | BSD-3-Clause | Strong. The pictures are JPEG files. Two of them show the first line of the chat, which names their client: SA-MP 0.3.DL-R1, with open.mp's modification                                                                  |

## The game's data files

| Key     | What it is                                                                                                                                  | How strong                                                         |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `stock` | `data/fonts.dat`, `models/fonts.txd`, `models/hud.txd`, `models/txd/LD_SPAC.txd` and `models/txd/LD_CARD.txd` of GTA San Andreas 1.0 for PC | The real thing. They are Rockstar's and are not in this repository |

| File                     | Size in bytes | SHA-256                                                            |
| ------------------------ | ------------- | ------------------------------------------------------------------ |
| `data/fonts.dat`         | 3,576         | `0b6ecb4493b0261eece4b025e31aa7b55ae68ca8529c4f7064b5b3b7297c913c` |
| `models/fonts.txd`       | 524,584       | `5ca77cddb15f96de29b3786cb5620492dbc310d29af2d1374e644d74f1a61cbf` |
| `models/hud.txd`         | 51,624        | `de3d9f867ccd3a7cc7d35f1cb6c43659d8abec7cbd68991f09dd30b872aab4f2` |
| `models/txd/LD_SPAC.txd` | 186,312       | `89f5837f9bc52f6a616b56e41b057a4870d0398491394c793aa817692215fce1` |
| `models/txd/LD_CARD.txd` | 441,000       | `fb96e3e0f956a34d5e021c1e93ba6bd33cd1f0bcddfc85ebbfa4326819cf6fad` |

Anyone who owns the game can check a rule marked file against their own copy. Modified copies of the two font files circulate, so compare the hash first.

The widths parsed from this `fonts.dat` are the ones other projects carry in their own tables. The other three were read from the same set of files, and were not compared with a second copy. What the pictures show of `hud.txd` and `LD_CARD.txd` is what these copies hold.

## Other editors, for cross-checking numbers

None of these decides a rule. They are other people's readings of the same game, and they are listed because they arrive at the same numbers, or because they do not.

| Key               | What it is                                                                                                                                                           | License                 | Note                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `leonardo541`     | [Leonardo541/TextDrawEditor](https://github.com/Leonardo541/TextDrawEditor/tree/51fd815ab21799fd476834cb29745229192293d7)                                            | MIT                     | Same sheet cells, width tables, line pitch and box padding. It has the two fixed widths swapped, and its own model of right aligned text |
| `sa-map-studio`   | [Walter-Correa/SA-Map-Studio](https://github.com/Walter-Correa/SA-Map-Studio/tree/462570477bc0e83ecdee40fe2c3c284eaec1ec01), `compile-sources/js/editor/tdrender.js` | MPL-2.0                 | Reads the player's own font files and follows the same font rules on a 640 by 448 canvas                                                 |
| `samp-web`        | [Count-Saint-Germain/SA-MP-Web](https://github.com/Count-Saint-Germain/SA-MP-Web/tree/c7f3b73329b968375f30d6b9e6dd2ede9b89cff9)                                      | AGPL-3.0 and Apache-2.0 | Its tests assert a line pitch of 9 and a box padding of 4                                                                                |
| `pawn-playground` | [xarutadas/pawn-playground](https://github.com/xarutadas/pawn-playground/tree/93a6b64634543d9c99bc333b442dcce509800869), `web/model3d.js`                            | MIT                     | Its model preview guesses the camera. Listed for where it differs                                                                        |
| `progress2`       | [Southclaws/progress2](https://github.com/Southclaws/progress2/tree/c36a769380595318b9389292207747b922d6c7d2), `progress2.inc`                                       | None stated             | A widely used progress bar include. Its box height formula is one of the community formulas the code contradicts                         |

## What each part rests on

The table at the end of each part names the file behind each rule. This is the short form.

| Part                                                         | Sources                                                                                                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [The canvas](canvas.md)                                      | `gta-m`, `gta-r`, `samp-r3`, `samp-r4`, `samp-r5`, `resamp`, `samp-2008`, `libsamp`, `omp-docs`                                                |
| [One primitive, many looks](properties.md)                   | `gta-m`, `samp-r3`, `samp-r4`, `samp-r5`, `resamp`, `samp-2008`, `omp`, `omp-sdk`                                                              |
| [Text](text.md)                                              | `gta-m`, `gta-r`, `samp-r3`, `samp-r4`, `samp-r5`, `samp-dashr`, `samp-2008`, `libsamp`, `omp-sdk`, `stock`, `leonardo541`                     |
| [Line breaking and alignment](layout.md)                     | `gta-m`, `gta-r`, `samp-r3`, `samp-r4`, `samp-r5`, `samp-2008`, `omp`, `omp-docs`, `leonardo541`                                               |
| [The box](box.md)                                            | `gta-m`, `gta-r`, `samp-r3`, `leonardo541`, `samp-web`                                                                                         |
| [Outline and shadow](outline-shadow.md)                      | `gta-m`, `gta-r`, `samp-r3`, `samp-r5`, `samp-2008`, `libsamp`, `omp`                                                                          |
| [Inline tokens](tokens.md)                                   | `gta-m`, `gta-r`, `samp-r3`, `samp-dashr`, `libsamp`, `omp-docs`, `sa-map-studio`, `stock`                                                     |
| [Sprites](sprites.md)                                        | `gta-m`, `gta-r`, `samp-r3`, `samp-r4`, `samp-r5`, `omp-docs`, `stock`                                                                         |
| [Model previews](previews.md)                                | `gta-r`, `samp-r3`, `samp-r4`, `samp-r5`, `resamp`, `samp-2008`, `libsamp`, `samp-mobile`, `omp`, `omp-docs`                                   |
| [Draw order](order.md)                                       | `gta-m`, `gta-r`, `samp-r3`, `samp-r4`, `samp-2008`, `libsamp`, `omp`, `omp-sdk`                                                               |
| [Sampling](sampling.md)                                      | `gta-m`, `gta-r`, `samp-r3`, `samp-r5`, `stock`                                                                                                |
| [The click area](selection.md)                               | `samp-r3`, `samp-r4`, `samp-r5`, `resamp`, `omp-docs`                                                                                          |
| [Validation and limits](limits.md)                           | `gta-m`, `samp-r3`, `samp-r4`, `samp-r5`, `resamp`, `samp-2008`, `omp`, `omp-sdk`, `omp-stdlib`, `omp-docs`                                    |
| [Differences and targets](targets.md)                        | `gta-m`, `gta-android`, `samp-r3`, `samp-r4`, `samp-r5`, `resamp`, `samp-2008`, `libsamp`, `samp-mobile`, `omp`, `omp-stdlib`, `sa-map-studio` |
| [What the documentation and folklore get wrong](folklore.md) | `gta-r`, `omp-docs`, `leonardo541`, `progress2`, `pawn-playground`                                                                             |

[What pictures of the game show](pictures.md) adds no rule of its own either: it holds the rules of the parts above to `nexquery`, `pb-plus`, `wild-west` and the pictures of `samp-r4`, with the `stock` files. [Still unknown](unknowns.md) lists what is left.
