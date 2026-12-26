# Heritance Aarah villa walkthrough, version 2: source

Independent recreation measured from the reference video. Not an official resort site.

## Folders
- `web/`: the viewer (Three.js). Run `npm install`, then `node build.mjs` to make the single offline `index.html`, or `node build.mjs --web <public address>` to make the hosted version in `dist/`.
- `blender/`: scripts that build the villa, simulate the fabrics and the sea, make the materials and bake the light. They use the fixed path `/home/claude`; change it to your own.
- `build/`: `villa.blend`, compressed models (`villa.opt.glb`, `props.opt.glb`), colliders (`col.json`), tour route (`path.json`), light levels (`lm.json`).
- `b2/`: finished textures and light maps (`tex/`), wave settings (`sea.json`).

## Order to rebuild everything
1. `tex.py`, `tex2.py`: materials from the photo scans (see Asset credits)
2. `sim.py`, `sim2.py`: cloth simulation for pillows, curtains, bed runner and loose covers
3. `ocean.py`, `sky.py`: looping wave simulation, sky photograph
4. `bake.py`, `uvisl.py`, `bake4.py` (once per light map), `lm2.py`: light
5. `exp.py`, `pack.sh`, then `node build.mjs` in `web/`

## What changed from version 1
- Materials come from photo scans instead of generated patterns.
- The sky is a real 360 degree sky photograph. It also lights the villa.
- The sea uses a wave simulation (two looping wave spectra with matching light patterns on the sand).
- Pillows, covers, curtains and the bed runner come from cloth simulation.
- Sunlight, shadows and bounced light are precomputed, so the graphics card has much less to do per frame.
- The thatched roofs went from about 1.1 million triangles to about 22,000, using photo-scanned palm leaves.
- The picture size adjusts itself to keep the walk smooth.

## How it was measured
- The camera path was solved from 579 of 583 video frames. Average error is about 0.6 pixels.
- Scale assumes the bathroom floor tiles are 60 cm. All sizes depend on that.
- Bedroom is about 4.9 x 5.4 m, with a sofa alcove about 0.8 m deep.

## Approximations (not clearly visible in the video)
- Bathroom ceiling, toilet corner, roof shape from above, neighbouring villas.
- Objects on shelves, the TV picture, and the swirl and bird artwork (same style, not a trace).
- The sky has more clouds than the day in the video.
- Guest name and logos were left out.

## Not modelled
- The "MARHABA" text on the bed, the pool or beach areas, and anything the video does not show.

## Asset credits (all CC0)
- Poly Haven (polyhaven.com): thatch_roof_angled, rough_linen, dark_wood, wood_table_001, brown_leather, walnut_veneer, oak_veneer_01, rosewood_veneer1, wood_planks_grey, velour_velvet, poly_wool_herringbone, cotton_jersey, painted_plaster_wall, beige_wall_001, concrete_wall_008, aerial_beach_01, coast_sand_01, kloofendal_48d_partly_cloudy_puresky
- ambientCG (ambientcg.com): Travertine009
- The original scans are not in this package (224 MB). Download them by the names above into `dl/ph/` if you want to remake the textures.
