# Engine: `blocky-studio/src/toon/toon.ts`

Units: a door is about 6.5 high, a table top about 9 wide. Camera looks along -z; the front of things is +z.

## A film
```ts
film([
  { id: "bolt", cue: 0, make: (c) => {          // build the scene once
      room(c.scene, { back: -1.2, window: [-4.6, 5] });
      const b = cyl(0.13, 2.3, metal(PAL.iron), [0, 3, 0], "x"); c.scene.add(b);
      return (t, u) => {                         // every frame: t = seconds in the shot, u = 0..1
        b.position.x = -0.95 * ramp(t, c.word(9), c.word(9) + 0.55);
        c.shoot(u, [1.6, 4.3, 12], [1.3, 4, 9.6], [0.6, 3, 0], [0.8, 3, 0], 42);
        return title("CLICK!", t, c.word(9));    // optional
      }; } },
]);
```
A frame must depend on its number only: no `Math.random`, no state kept between frames.

## Helpers
| Helper | Use |
|---|---|
| `mat(colour or texture, [repeat])` | flat cartoon paint |
| `metal(colour)` | adds hard light streaks: steel, brass |
| `woodTex(colour, seed, planks)` `paintTex` `dotsTex` `speckTex` | wood with grain, plaster, dotted cloth, stone and clay |
| `box(w,h,d,mat,[x,y,z],round)` | soft-edged box, texture keeps its scale |
| `cyl(r,h,mat,at,axis)` `lathe([[r,y],...])` | rods, discs; turned legs, knobs, pots, pins |
| `plate(outline, holes, depth, mat, at)` | **cutaways**: any flat shape with real openings |
| `circle` `rect` `gear(teeth,r,depth,mat)` | outlines and cog wheels |
| `rope(points,r,mat)` + `.to(points)` | thread, wire, belt, hose that moves |
| `spring(r,turns,h,wire,mat)` + `.fit(height)` | spring that is squeezed |
| `arrow(points)` + `.draw(0..1)` | red arrow "this way" |
| `room({back, floor, rail, window, wall, boards})` `shelf(scene,x,y,z,w)` | the workshop |
| `ramp(t,a,b)` `settle(x)` `lerp` `ease` | smooth move, landing bounce |
| `title(text,t,from)` | big yellow word, at most 2-3 per film |

Captions are drawn by the engine from the words: nothing to do.

## How to build a cutaway
1. Write the real geometry as numbers first (pin lengths, wheel radius, where things touch).
2. Draw the cut face with `plate`; where a channel is open at one side, draw it as part of the outline, not as a hole.
3. Put a dark `PAL.hole` box behind it, so openings read as depth.
4. Moving parts sit inside the channels at z around 0. Compute their position from what pushes them (the pin height is the key's profile under it), never by hand.
5. One accent colour for the part the sentence is about.

## Ink lines
Lines come from a second pass: object borders, folds over about 60 degrees and depth steps. Two objects that belong together get one outline by giving both the same `mesh.userData.ink` number (1000 and up).

## Look since the vacuum film (`vacuum.ts` is the best example)
- Real materials: `mat` (dull), `plastic` (shiny), `metal`, `glass(colour, opacity)` (clear, darker at its edge), `smoke` (soft dust cloud on spheres). Glass and smoke get no ink lines: give clear parts opaque `ring`s so that their shape reads.
- Each picture is 8 passes: soft shadows, clean edges, motion blur. Keep spins under half the blade spacing per frame (5 blades: at most about 14 rad/s), or they seem to turn backwards.
- **The camera circles the thing**: `living(scene)` is a room with four different walls, `c.orbit(look, distance, yaw, pitch, fov)` films it from every side. Turn 60-130 degrees per shot, come closer on the word that matters, keep the distance under 11.5.
- `swarm(scene, geometry, material, n, colours)` draws hundreds of crumbs, air strokes, carpet strands. `o.userData.soft = true` calms their ink lines. Air = light blue strokes along a path, dirt = brown crumbs along the same path.

## Dubbing a finished film into another language
Captions are drawn into the frames, so a dub is a new voice plus a new render, not a new soundtrack.
1. New project folder `projects/<name>-uz/` with `voice/` (narrator.mp3, cut.json, times.json) and a copy of `make_sounds.py` that reads word numbers through `lang.json`.
2. `lang.json`: `map` = word number used in the shots -> word number in the new script (every number used by a cue, `c.word()` or a sound), `tr` = big on-screen words translated. A missing number stops the render.
3. `SPEECH=uz LABX=3 bash scripts/toon_voice.sh <name>-uz`, then a board, then `SPEECH=uz LABX=3 bash scripts/toon_film.sh <film> <name>-uz`. Captions longer than 21 characters are split automatically.
4. The local speech check barely knows Uzbek: "words heard" is low even when the voice is clear. Compare letters, and ask the user to listen.
