# Heritance Aarah villa walkthrough, version 7: source

Independent recreation measured from the reference video. Not an official resort site.
Made by Jeet, Jeet 3D Websites. WhatsApp +91 8447084908

## Folders
- `web/`: the viewer (Three.js). Run `npm install`, then `node build.mjs` to make `index.html`.
- `blender/`: scripts that build the villa, simulate the fabrics and the sea, make the materials and bake the light. They use the fixed path `/home/claude`; change it to your own.
- `build/`: `villa.blend`, `hm.blend` (honeymoon props), compressed models (`villa.opt.glb`, `props.opt.glb`, `hm.bin`), colliders (`col.json`), tour route (`path.json`), light levels (`lm.json` day, `lm2.json` sunset).
- `b2/`: finished textures and light maps (`tex/`), wave settings (`sea.json`), sunset sun position (`dusk.json`).
- `material-maker/`: `resort_wicker.ptex`, the editable wicker material.
- `v7/`: everything new in version 7: the lagoon and the island for the drone film, and the distance check for the flights.
- `v6/`: everything new in version 6: toilet, shower button and speaker, sea animals (`life/`), music (`music/`), television films.
- `v5/`: everything new in version 5: doors, bottles, snorkel set, light for them, butler (`ppl/`).
- `voice/`: what the butler says, word times, and the scripts that make the recordings.
- `v4/`: everything new in version 4: moving parts, taps, shower, sign, sea life (`life/`), guests and vehicles (`ppl/`), sounds (`snd/`).

## Order to rebuild everything
1. `tex.py`, `tex2.py`, `tex3.py`, `crease.py`, `fruit.py`, `hmtex.py`: materials (see Asset credits)
2. `sim.py`, `sim2.py`: cloth simulation for pillows, curtains, bed runner and loose covers
3. `ocean.py`, `sky.py`, `sky2.py`: looping wave simulation, day sky, sunset sky
4. `bake.py`, `uvisl.py`, then `bake5.py` once per light map (add `dusk` for sunset), `lm2.py` (add `dusk`): light
5. `hm.py`, `hmbake.py -- day`, `hmbake.py -- dusk`, `hmexport.py`, `node web/hmenc.mjs`: honeymoon props and their light
6. `exp.py`, `pack.sh`, then `node build.mjs` in `web/`

### New in version 4
1. `edit4.py`: takes the finished villa apart where things have to move (doors, drawers, cupboards), opens the slab under the glass floor, removes ladder, bowl, old taps and shower. Then `exp.py`, `pack.sh`
2. `goods.py`, `v4.py`, `v4bake.py -- day .45`, `v4bake.py -- dusk .45`, `v4exp.py`, `node web/v4enc.mjs`: drawers and contents, taps, shower, sea stairs, J3D board, each with its own light
3. `tvcard.py`: the maker's card on the television
4. `life/fishmake.py` to `fishmake4.py`, `reef2.py` (coral pictures), `reef2g.py` (coral meshes), `lifexp2.py`, `node web/genc.mjs life`: fish, rays, sharks, seahorses, starfish, coral garden
5. `ppl/clips.py`, `cast.py`, `rbp.py`, `export.py`, `dogp.py`, `veh.py`, `pack.py`, `node web/pplenc.mjs`: guests, dog, bicycles, golf cart and their motions. The scripts need the Rocketbox, MakeHuman and CMU downloads named in `THIRD-PARTY.md`
6. `snd/synth.py`: taps, bath, shower, drawers, doors, splashes, bell and cart, all calculated

### New in version 5
1. `tags.py`, `v5.py` (called by `v4.py`): front door that opens onto the porch, frosted toilet door, bottles, glasses, snorkel set. `old5.py`, `bake6.py`, `merge6.py`, `lm2.py`: new light only where these things changed it. Then `v4exp.py`, `node web/v4enc.mjs`
2. `ppl/btlclips.py`, `ppl/btlmesh.py`, `ppl/btlpack.py`, `node web/btlenc.mjs`: the butler (Rocketbox Business_Male_06): 52 joints, 23 face shapes, motion-captured walk and gestures
3. `lightprobes.py`: measures the light at 51 places in the page itself (day and sunset), so that he is lit like the room he stands in
4. `voice/g2p.py`, `voice/tts.py`, `voice/make.py`: the recordings from `voice/script.json`, with word times and mouth shapes in `voice/voice.json`. Needs the Kokoro model files. `check.py` and `wer.py` listen to them with speech recognition
5. In `web/src/`: `gait.js` (walking for everybody: the foot on the ground stays put), `butler.js` (body, face, hands, light, shadow), `escort.js` (the visit, stop by stop, and his company for a guest who explores alone), `voice.js` (sound, text and mouth in step)

### New in version 6
1. `v6/v6.py`, `v6save.py`, `v6bake.py -- day 14`, `v6bake.py -- dusk 14`, `v6exp.py`, `node web/v6enc.mjs`: ceramic toilet, push button for the rain shower, walnut speaker, each with its own light. `slab.py`, `wcroom.py -- day 2048 160`, `wcroom.py -- dusk 2048 160`, `wclamp.py -- 2048 200`, `lampmerge.py`: the toilet room without the wall panel that stood in it, and its ceiling lamp, in the bathroom's light maps
2. `v6/life/sp6b.py` (uses `sp6a.py`, `sp6.py`), `lifexp6.py`, `node web/genc.mjs life6`: octopus, turtle, squid, lionfish, anemone, giant clam, porcupine fish, moon jelly. They live in `web/src/life6.js`
3. `v6/music/make.py`: three tunes, played by FluidSynth with the FluidR3 instruments
4. `v6/film6.py 1`, `film6.py 2`, `cut6.py 1`, `cut6.py 2`: the two television films, recorded in the page itself (the finished films, `tvf1` and `tvf2`, are in `../assets/`; copy them to `b2/tex/` before a build)
5. `voice/takes.py`, `takes2.py`, `make6.py`: the new voice (Supertonic 3), several takes for every sentence, the best one kept
6. In `web/src/`: `arms.js` (arms, hands and fingers), `escort.js` (new tour, sending the butler away and calling him back), `music.js`, `tv.js`, the visitor's golf cart in `people.js`, its lay-by in `outside.js`

### New in version 7
1. `v7/world.py` (where everything lies), `seamap.py` (depth, corals and white water of the lagoon), `island.py` (ground, tree crowns, places of palms and houses), `frond.py` (leaf of a coconut palm): all calculated, no downloads
2. In `web/src/`: `air.js` (island, palms, beach houses, long jetties with their villas, boats), `drone.js` (the eight flights: places, looks, angles), new parts of the sea in `glsl.js`, a second shadow picture for the whole lagoon in `main.js`
3. `v7/walls.py`, `clearance.py`: take the finished villa out of the page and measure how far every flight stays from walls, doors and furniture (at least 27 cm)

## Views
- `?view=drone` starts the drone film by itself. It can be joined with the others: `?view=sunset,drone`.
- `?view=sunset`, `?view=honeymoon` or `?view=sunset,honeymoon` at the end of the link opens the page that way.
- Light maps: `lm_*` day, `ls_*` sunset, `hx_*` contact shade and candle glow of the honeymoon props.

## What changed from version 6
- Drone film with eight flights from outside to inside, as one film or one by one.
- The villa now lies in a whole lagoon: reef, deep sea, island, two more jetties with 58 villas, boats. It can also be seen from the jetty.
- The small gap between the two roofs is closed, and the bathroom mirror no longer gets dark on small screens.

## What changed from version 5
- The butler's arms and hands are worked out anew: he turns before he shows something, his hand closes round the real handle and follows it, no arm swings behind his back, no jumps between two gestures.
- He keeps clear of walls, furniture and open doors on the whole way.
- Warmer voice, shorter sentences, small pauses. Speed switch from 1x to 2x.
- He can be sent away and called back at any time, and asks at the end of the tour.
- Soft music in the room from a speaker, television with two films and a seat to watch them from.
- New ceramic toilet under a ceiling lamp. A wall panel that stood 9 cm inside that room is gone, so its tiled wall, the paper roll and the bin show completely.
- A golf cart for the visitor, and different sea animals by every neighbouring villa.

## What changed from version 4
- A butler shows the villa and explains it by voice. He opens doors, cupboards, fridge and taps by hand. The camera follows him; the guest can look around at any time.
- The front door opens onto the porch instead of into the wall. Shower and toilet doors open fully (about 90 degrees). The toilet door is frosted glass.
- Nobody glides any more: the recorded walks had been moved twice. Steps now follow the real speed, and a standing guest who turns takes steps.
- The mini bar shows what the resort lists for an Ocean Villa: two bottles of wine, a sparkling wine on ice, two bottles of spirits, coffee and tea. A snorkel set hangs at the steps into the sea.

## What changed from version 3
- Walking is 40 % faster. The bathroom ladder, the bowl on the jetty, the lantern on the deck and the candles on the floor are gone.
- Doors, drawers, cupboards, mini bar, taps, bath and shower work, with sound.
- The glass floor is clear. Below it lies a coral garden: table, staghorn, brain and boulder corals, a sea anemone and giant clams. Fish, rays, small sharks, seahorses and starfish live there and in the lagoon. Light is bent by the water as it should be.
- Visitors can take the stairs into the sea, swim and dive.
- Guests walk and cycle on the jetty, a butler drives a golf cart, families and a dog swim by the neighbouring villas. They make way for each other and for the visitor.
- The television and a board on the hut wall show the maker's name and open WhatsApp.
- The picture is as sharp as the graphics card allows: the page measures its speed at the start, keeps walking smooth, and goes to full sharpness when the visitor stands still.

## What changed from version 2
- Woods, wicker, leather, fruit and metals use measured values or new photo scans, matched to colours in the video.
- Lacquered wood has its own smooth top layer, and every board catches the light at a slightly different angle.
- Cushions keep the shape of sewn cushions. The terrace chairs are woven.
- Sunset light with lamps on, and a honeymoon set-up (own design), can be switched on and off.

## How it was measured
- The camera path was solved from 579 of 583 video frames. Average error is about 0.6 pixels.
- Scale assumes the bathroom floor tiles are 60 cm. All sizes depend on that.
- Bedroom is about 4.9 x 5.4 m, with a sofa alcove about 0.8 m deep.

## Approximations (not clearly visible in the video)
- Bathroom ceiling, toilet corner, roof shape from above, neighbouring villas.
- Objects on shelves, the TV picture, and the swirl and bird artwork (same style, not a trace).
- The day sky has more clouds than the day in the video.
- The sunset and the honeymoon set-up are not in the video. The direction of the sunset is a choice, not a measurement.
- Butler, guests, animals, vehicles and the contents of drawers are invented. Only a few cupboard shelves are visible in the video.
- Guest name and logos were left out.

## Not modelled
- The "MARHABA" text on the bed, the pool or beach areas, and anything the video does not show.

## Asset credits
- Poly Haven (polyhaven.com, CC0): thatch_roof_angled, rough_linen, dark_wood, wood_table_001, brown_leather, walnut_veneer, oak_veneer_01, rosewood_veneer1, wood_planks_grey, velour_velvet, poly_wool_herringbone, cotton_jersey, painted_plaster_wall, beige_wall_001, concrete_wall_008, aerial_beach_01, coast_sand_01, kloofendal_48d_partly_cloudy_puresky, belfast_sunset_puresky, wooden_lantern_01, ceramic_vase_01, food_apple_01, bananas, food_pomegranate_01, food_kiwi_01, food_lychee_01, food_lime_01
- ambientCG (ambientcg.com, CC0): Travertine009, Wood060, Wood066, Wood051, Fabric030, Fabric061, Leather038
- Physically Based (physicallybased.info, CC0): measured values for metals, porcelain, concrete and blacks
- Material Maker (materialmaker.org, MIT): used to design the wicker
- Three.js, meshoptimizer (MIT)
- People, voice, animals and motions: see `THIRD-PARTY.md`
- The original scans are not in this package. Download them by the names above into `dl/ph/`, `dl/acg/` and `dl/m/` if you want to remake the textures.
