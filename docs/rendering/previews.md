# Model previews

Part of [How the game draws a TextDraw](../rendering.md).

A TextDraw with font 5 shows a 3D model: a skin, a vehicle or an object. The client renders the model into a texture of its own, off the screen, and then draws that texture the way it draws a sprite.

## When the model is rendered

- On the first game frame after the TextDraw is shown, and once only. The texture is kept and drawn on every frame after that.
- Again after the graphics device is reset. The client frees the texture then and renders it anew on the next frame.
- Again when the script shows the TextDraw anew. Changing the model, the rotation, the zoom or the colors does nothing on screen until then.

Until the texture exists, the TextDraw has no texture slot and is drawn as text. See [One primitive, many looks](properties.md).

## Which models

The client reads the model number as a signed 16-bit value.

| Model number                | Rendered as                                                                               |
| --------------------------- | ----------------------------------------------------------------------------------------- |
| A skin                      | A ped. A skin is a number from 0 to 30000 that the game's definition files declare as one |
| 400 to 611                  | A vehicle                                                                                 |
| 321 to 373, and 615 or more | An object. If the game has no such model, the placeholder model 18631                     |
| Below 0                     | A custom object. If the client has no such model, 18631                                   |
| Anything else               | Never rendered. The TextDraw stays in the text path                                       |

Model numbers of 20000 or more read past the game's model table. Number 20000 crashed the original client when it was tried.

Four objects are always replaced by 18631: 1373, 3118, 3552 and 3553. Two vehicles are replaced by others: 569 becomes 537 and 570 becomes 538.

## The target

| Property | Value                                                                                 |
| -------- | ------------------------------------------------------------------------------------- |
| Size     | 256 by 256 pixels, whatever the text size                                             |
| Format   | 32 bits, with alpha                                                                   |
| Depth    | Its own depth buffer, 256 by 256, shared by all previews                              |
| Cleared  | To the background color of the TextDraw, alpha included. The depth is cleared with it |

The background color is the one `TextDrawBackgroundColor` sets. The box color is not used.

## The camera

The camera is created once and is the same for every preview. Coordinates are the game's: `x` to the east, `y` to the north, `z` up.

| Property    | Value                    |
| ----------- | ------------------------ |
| Position    | (0, 0, 50)               |
| Looks       | Along `-y`, with `+z` up |
| Projection  | Perspective              |
| View window | 0.5 by 0.5               |
| Near plane  | 0.01                     |
| Far plane   | 300                      |

The view window is the tangent of half the field of view, so the field of view is `2 * atan(0.5)`, 53.13 degrees, both across and down. The view is square.

At a distance `d` in front of the camera the view is `d` wide and `d` high.

## Light and render state

- The client adds one light of its own: an ambient light, white. It is not the only one. The game's own ambient light and its sun are in the same world, and the engine lights a model with all of them.
- A skin or an object comes out flat all the same, as bright as its textures: its materials give the whole of the ambient light back, and the client's light alone is already full. One kind of material is the exception: one that has a color of its own and tints its model with it. That color is multiplied by all the ambient light there is, the game's included, so it comes out brighter than the file has it and changes with the game's time of day. A stock vehicle is not flat either. Its materials give back half of the ambient light or less, but the game lights most of its paint with one light more, that of the highlights, so the paint comes out a little brighter than its color. It carries the game's reflections as well. How much of all this there is goes by the game's time of day and its weather.
- Depth test on, depth write on, smooth shading, fog off.
- For objects the client also sets the alpha test reference to 0, and writes 0 to the cull mode, which is not one of the cull modes the engine names. What that does was not seen.

The formulas, and what each material makes of them, are in [The models a preview draws](../models.md#light).

## Where the model is put

`r` is the radius of the model's collision sphere and `(cx, cy, cz)` its center. Both come from the model's collision data, with three things to know:

- A vehicle's radius is not the one in its file. When the game makes the first vehicle of a model, it grows the model's collision sphere to reach the far corners of its box and its wheels at their lowest. For model 411 the radius goes from 2.7614 to 3.1989, which puts the vehicle 13% further away.
- All weapons share one sphere of radius 0.25 around the origin, whatever their size. A weapon at zoom 1 is 0.6625 units from the camera.
- A model with no collision data has a radius of 0. A custom object that brings none has that of the model it is based on.

See [The models a preview draws](../models.md#collision-bounds).

| Kind    | Place                                                             |
| ------- | ----------------------------------------------------------------- |
| Ped     | At `(0, -2.25 * zoom, 50.05)`. For skin 162, `z` is 50.15         |
| Vehicle | At `(0, (-1 - 2 * r) * zoom, 50)`                                 |
| Boat    | At `(0, -5.5 - 2.5 * r, 50)`. The zoom is not used                |
| Object  | Its origin is moved by `(-cx, (-0.1 - 2.25 * r) * zoom, 50 - cz)` |

The camera is at `y = 0` and looks toward negative `y`, so the model is in front of it at a distance of the `y` value without its sign.

- A ped is 2.25 units away at zoom 1. The view is 2.25 units high there, which holds a standing ped.
- A vehicle is `1 + 2 * r` away at zoom 1, one unit further than the width of its sphere.

### Zoom

The zoom multiplies the distance. A larger zoom puts the model further away, so it looks smaller. 1 is the default. A zoom below 1 brings the model closer.

### Rotation

The three rotation values are angles in degrees, about the `x`, `y` and `z` axes. The client applies them in that order, skipping any that is 0. Each one is combined before what was applied earlier, which makes it a turn about the model's own axis.

Seen from the outside, with axes that do not move, that is the same as: turn the model about `z`, then about `y`, then about `x`, and then put it in its place. The model turns about its own origin. Its place does not change.

The placeholder model 18631 is turned 180 degrees about `z` and the rotation of the TextDraw is not used for it.

A positive angle turns by the right hand rule, counterclockwise for a viewer the axis points at. That is how the engine's rotation routine builds its matrix.

With no rotation, the camera sees the side of the model that points to `+y`. The game's models face `+y`, so a preview with no rotation shows a ped or a vehicle from the front, with the model's own right on the left of the picture.

| Angle        | In the picture                               |
| ------------ | -------------------------------------------- |
| `z` positive | The front swings to the right                |
| `x` positive | The model leans back and shows its underside |
| `x` negative | The model shows its top                      |
| `y` positive | The model rolls counterclockwise             |

The matrices are in [The models a preview draws](../models.md#rotation).

### Vehicle colors

If both preview colors are set, the vehicle is painted with them before it is rendered. They are numbers of a table of 256 colors that the client carries itself and puts in the place of the game's own. Its first 127 entries are those of the game's `data/carcols.dat`, every one of them. The client takes a number as one byte.

If either is -1, the client does not paint the vehicle, and it keeps the colors the game gave it when it made it. Those are not fixed: the game takes the next pair of the model's list in `carcols.dat`, one further for every vehicle of that model it has made since it started. The editor shows the pair the first vehicle of the model gets, and asks for both colors.

One more thing about a vehicle is left to chance when the game makes it: which of its extra parts it has. See [The models a preview draws](../models.md#a-vehicle).

### Peds

The client creates a ped, gives it the model, runs one step of the game's animation update, and renders it. So a ped stands in an animated pose, not in the flat pose its model file holds.

The pose is one instant of the idle animation of the skin's animation group. The step is 100 seconds long, and the animation loops, so the instant is 100 seconds counted around the loop: 1.0 second into `idle_stance`, which lasts 1.5, for the 168 skins of the group `man`. See [The models a preview draws](../models.md#a-skin).

## How the result is drawn

The texture is drawn like a sprite. See [Sprites](sprites.md).

| Edge   | In pixels          |
| ------ | ------------------ |
| Left   | `x * sx`           |
| Top    | `y * sy`           |
| Right  | `(x + sizeX) * sx` |
| Bottom | `(y + sizeY) * sy` |

- It is tinted by the text color, alpha included. With the default text color the model is slightly dim.
- The texture keeps the alpha it was cleared with where nothing is drawn. A background color with an alpha of 0 leaves only the model.
- What is blended into the texture, such as the glass of a vehicle, blends its alpha in as well as its color. So what is behind the TextDraw shows through a little there, on an opaque background color too.
- The render is square. A rectangle that is not square in pixels stretches it. It is square on a given screen when `sizeY = sizeX * sx / sy`, which is a different `sizeY` on every screen shape.

One reimplementation of the client for Android draws the texture upside down, to make up for how its own render target is stored. The editor shows the model upright.

## What is confirmed for the PC client

| Point                                                           | Standing                                                                                                                                                                                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The 256 by 256 target, its format and the shared depth buffer   | Read in three PC sources, and seen in a trace of the original client                                                                                                                                 |
| The camera, the clip planes, the view window, the ambient light | Read in three PC sources, one of them matched to the original bytes                                                                                                                                  |
| The clear to the background color                               | Read in three PC sources, and seen in a trace of the original client                                                                                                                                 |
| Where peds and vehicles are put, and the two replaced vehicles  | Read in three PC sources, one of them matched to the original bytes. Seen in [pictures of a reimplemented client](../models.md#what-pictures-settled), but for the two replaced vehicles             |
| Where objects are put, and the four replaced objects            | Read in two PC sources. The matched one has not reached this routine yet                                                                                                                             |
| Drawn in the sprite rectangle with the text color               | Seen in a Direct3D call log of the original client                                                                                                                                                   |
| The upside down draw                                            | Known only from an Android reimplementation                                                                                                                                                          |
| The direction of a positive rotation                            | Read in the engine's rotation routine. Seen in [pictures of a reimplemented client](../models.md#what-pictures-settled)                                                                              |
| The pose of a ped                                               | Read in the game's code and in its animation file. Seen in [pictures of a reimplemented client](../models.md#what-pictures-settled) for skin 7                                                       |
| The colors of a vehicle with no preview colors                  | Read in the game's code: the next pair of the model's list. Not seen                                                                                                                                 |
| Any shading beyond the ambient light, such as reflections       | Read in the game's code: the game's own lights and, for vehicles, its highlights and its reflections. Seen in [pictures of a reimplemented client](../models.md#what-pictures-settled) for model 411 |

A reimplemented client is not the original, but the one in those pictures runs in the original game, which draws the model, and its notes say it makes the same Direct3D calls for a preview.

The open points are listed with the screenshot that would settle each in [Still unknown](unknowns.md).

## What the editor needs for an exact preview

The numbers above are enough for the camera. The model's own data is not in this project: the mesh, its textures, and for vehicles and objects the collision sphere that sets the distance. A vehicle's collision data is inside its model file. An object's is in the game's collision archives.

What the game makes of that data before the client draws it is a subject of its own: which of a file's parts are shown, where a vehicle stands, how its paint is chosen and lit, which pose a skin takes. It is in [The models a preview draws](../models.md), with the formats of the files. All of it is read from the player's own game folder, and [What a preview needs](../assets.md#what-a-preview-needs) lists the files.

## How this is known

| Rule                                                    | Known from    | Where                                                                                                                                                                           |
| ------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rendered once, for each preview without a slot          | source        | `samp-r3` `CTextDraw.cpp` (`CreatePreview`), `SimplePools.cpp`; `samp-r4` section 14.3a                                                                                         |
| Freed and rendered again after a device reset           | source        | `samp-r4` section 14.3a                                                                                                                                                         |
| Nothing is sent again until the script shows it         | source        | `omp` `Server/Components/TextDraws/textdraw.hpp`; `samp-2008`                                                                                                                   |
| Which model numbers render as what                      | source        | `samp-r3` `CTextDraw.cpp`; `samp-r4` section 14.3a                                                                                                                              |
| What counts as a skin                                   | source        | `samp-r3` `TxdAndPools.cpp` (`IsPedModel`); `samp-r5` `closure_actor_model_valid.cpp`                                                                                           |
| Number 20000 crashed the client                         | game          | `samp-r4` section 14.3a, measured on the original client                                                                                                                        |
| The target, its format and its clear                    | source, game  | `samp-r3` `Labels.cpp`, `Snapshot.cpp`; `samp-r5` `closure_preview_renderer_owner.cpp`; `libsamp` trace                                                                         |
| The camera                                              | source        | `samp-r3` `Labels.cpp`; `samp-r5` `closure_preview_renderer_owner.cpp`; `samp-r4`; `resamp`                                                                                     |
| The field of view                                       | derived       | From the view window                                                                                                                                                            |
| The light and the render state                          | source        | `samp-r3` `Snapshot.cpp`; `samp-r5`; `gta-r` `rwplcore.h` for the names of the states                                                                                           |
| The game's own lights also light the model              | source        | `gta-m` `nodeD3D9AtomicAllInOne.c`, `d3d9rendst.c`, `Renderer.cpp`: see [The models a preview draws](../models.md#how-it-is-drawn)                                              |
| Skins and objects come out flat, vehicles do not        | source, file  | The surface values of the model files measured for [The models a preview draws](../models.md#light), and the light of [its highlights](../models.md#highlights)                 |
| A material with a color of its own is not flat          | source, file  | `gta-m` `d3d9rendst.c` (`RwD3D9SetSurfaceProperties`); 2,235 of the 15,089 materials of the custom objects measured                                                             |
| Ped and vehicle placement                               | source        | `samp-r3` `Snapshot.cpp`; `samp-r5` `closure_ped_preview_render.cpp`, `closure_vehicle_preview_render.cpp`; `samp-r4`                                                           |
| A vehicle's radius is grown, and weapons share a sphere | source, file  | `gta-m` `Automobile.cpp` (`SetupSuspensionLines`), `FileLoader_overlay.cpp` (`LoadWeaponObject`), `Init_overlay.cpp`; the model file, handling line and definition of model 411 |
| Object placement and the replaced objects               | source        | `samp-r3` `Snapshot.cpp`; `samp-r4` section 14.3a; `resamp` `ModelPreview.cpp`                                                                                                  |
| Zoom multiplies the distance                            | source        | The same. `omp-docs` `TextDrawSetPreviewRot.md` says the same in words                                                                                                          |
| Rotation order and how each turn is combined            | source        | `samp-r3` `Snapshot.cpp`; `samp-r4` section 14.3a; `gta-r` `rwplcore.h`                                                                                                         |
| The same rotation seen with fixed axes                  | derived       | From the row above                                                                                                                                                              |
| The direction of a positive rotation                    | source        | `gta-m` `bamatrix.c` (`RwMatrixRotate`), in its RenderWare part                                                                                                                 |
| What each angle does in the picture                     | derived, game | From the direction, the order and the camera. The turns about `x` and `z` agree with the pictures of [The models a preview draws](../models.md#what-pictures-settled)           |
| What the camera sees with no rotation                   | derived       | From the camera and the placement, which agree with the same pictures                                                                                                           |
| Vehicle colors only when both are set                   | source        | `samp-r3` `Snapshot.cpp`; `samp-r5` `closure_vehicle_preview_render.cpp`                                                                                                        |
| The client's own table of 256 colors                    | source, file  | `samp-dashr` `saco/game/patches.cpp`, `saco/game/vehicle.cpp`; compared with `data/carcols.dat` of the game                                                                     |
| The colors and the extras the game gives a new vehicle  | source        | `gta-m` `Automobile.cpp`, `Vehicle.cpp`, `VehicleModelInfo.cpp` (`ChooseVehicleColour`, `CreateInstance`)                                                                       |
| The animation step for peds                             | source        | `samp-r3` `Snapshot.cpp`; `samp-r5` `closure_ped_preview_render.cpp`; `samp-r4`                                                                                                 |
| Which animation, and which instant of it                | source, file  | `gta-m` `Ped.cpp` (`CPed::SetModelIndex`), `AnimBlendUpdate.cpp`, `AnimBlendNode.cpp`; `data/animgrp.dat` and `anim/ped.ifp` of the game                                        |
| Drawn in the sprite rectangle with the text color       | game          | `samp-r4` section 14.3a, from a Direct3D call log of the original client                                                                                                        |
| A vehicle's collision data is in its model file         | source        | `gta-r` `FileLoader.cpp`, `Plugins/CollisionPlugin/CollisionPlugin.cpp`                                                                                                         |
| The upside down draw on Android                         | source        | `samp-mobile` `game/textdraw.cpp`                                                                                                                                               |

The keys in the last column are listed in [Sources](sources.md).
